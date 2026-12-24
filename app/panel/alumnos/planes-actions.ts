"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentProfe } from "@/lib/auth/profe";
import { describirErrores, planSchema, type PlanDatos } from "@/lib/planes";
import { datosEnvio, guardarCodigoNuevo, type EnvioPlan } from "@/lib/planes-server";
import { createClient } from "@/lib/supabase/server";

const ERROR_GENERAL = "No pudimos guardar el plan. Probá de nuevo en unos minutos.";
const idSchema = z.uuid();

export type { EnvioPlan };

export type GuardarPlanResult =
  | { ok: true; planId: string; envio?: EnvioPlan }
  | { ok: false; message: string; errores?: string[] };

/**
 * Guarda el plan entero (crea si no hay planId). Con enviar = true queda visible en el link
 * del alumno y devuelve los datos del mensaje de WhatsApp.
 */
export async function guardarPlan(
  alumnoId: string,
  planId: string | null,
  datos: PlanDatos,
  enviar: boolean,
  plantillaId: string | null = null,
): Promise<GuardarPlanResult> {
  const profe = await getCurrentProfe();
  if (
    !idSchema.safeParse(alumnoId).success ||
    (planId && !idSchema.safeParse(planId).success) ||
    (plantillaId && !idSchema.safeParse(plantillaId).success)
  ) {
    return { ok: false, message: ERROR_GENERAL };
  }

  const parsed = planSchema.safeParse(datos);
  if (!parsed.success) {
    return { ok: false, message: "Revisá el plan:", errores: describirErrores(parsed.error, datos) };
  }
  const d = parsed.data;
  const cambios = {
    nombre: d.nombre,
    desde: d.desde,
    dias_modo: d.dias_modo,
    semanas: d.semanas,
    ...(enviar ? { estado: "enviado", enviado_at: new Date().toISOString() } : {}),
  };

  const supabase = await createClient();
  let id = planId;
  if (id) {
    const { data, error } = await supabase.from("planes").update(cambios).eq("id", id).eq("alumno_id", alumnoId).select("id");
    if (error || !data?.length) {
      console.error("[planes] No se pudo guardar:", error?.message ?? "sin permiso o no existe");
      return { ok: false, message: ERROR_GENERAL };
    }
  } else {
    const { data, error } = await supabase
      .from("planes")
      .insert({ ...cambios, alumno_id: alumnoId, creado_por: profe.id, plantilla_id: plantillaId })
      .select("id")
      .single();
    if (error || !data) {
      console.error("[planes] No se pudo crear:", error?.message);
      return { ok: false, message: ERROR_GENERAL };
    }
    id = data.id;
  }

  if (!enviar) return { ok: true, planId: id };
  const envio = await datosEnvio(alumnoId, d.nombre);
  if (!envio) return { ok: false, message: "Guardamos el plan, pero no pudimos armar el link del alumno. Probá de nuevo." };
  return { ok: true, planId: id, envio };
}

/** Para volver a abrir el popup de WhatsApp de un plan ya enviado. */
export async function envioDePlan(planId: string): Promise<EnvioPlan | null> {
  await getCurrentProfe();
  if (!idSchema.safeParse(planId).success) return null;
  const supabase = await createClient();
  const { data: plan } = await supabase.from("planes").select("alumno_id, nombre, estado").eq("id", planId).maybeSingle();
  if (!plan || plan.estado !== "enviado") return null;
  return datosEnvio(plan.alumno_id, plan.nombre);
}

export async function borrarPlan(planId: string): Promise<{ ok: false; message: string } | undefined> {
  await getCurrentProfe();
  if (!idSchema.safeParse(planId).success) return { ok: false, message: ERROR_GENERAL };
  const supabase = await createClient();
  const { data, error } = await supabase.from("planes").delete().eq("id", planId).select("alumno_id");
  if (error || !data?.length) {
    console.error("[planes] No se pudo borrar:", error?.message ?? "sin permiso o no existe");
    return { ok: false, message: "No pudimos borrar el plan. Probá de nuevo en unos minutos." };
  }
  redirect(`/panel/alumnos/${data[0].alumno_id}/plan`);
}

/** Crea el link personal o lo cambia por uno nuevo (el anterior deja de funcionar). */
export async function cambiarLinkPlan(alumnoId: string): Promise<{ ok: boolean; message?: string }> {
  await getCurrentProfe();
  if (!idSchema.safeParse(alumnoId).success) return { ok: false, message: ERROR_GENERAL };
  const supabase = await createClient();
  const { data: alumno } = await supabase.from("alumnos").select("id").eq("id", alumnoId).maybeSingle();
  if (!alumno) return { ok: false, message: "No encontramos a este alumno." };
  const codigo = await guardarCodigoNuevo(alumnoId);
  if (!codigo) return { ok: false, message: "No pudimos cambiar el link. Probá de nuevo en unos minutos." };
  refresh();
  return { ok: true };
}
