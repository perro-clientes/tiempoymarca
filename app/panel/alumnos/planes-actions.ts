"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentProfe } from "@/lib/auth/profe";
import { planSchema, type PlanDatos } from "@/lib/planes";
import { absoluteUrl } from "@/lib/site-url";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const ERROR_GENERAL = "No pudimos guardar el plan. Probá de nuevo en unos minutos.";
const idSchema = z.uuid();

/** Lo que necesita el popup para mandar el plan por WhatsApp. */
export type EnvioPlan = { alumno: string; whatsapp: string | null; plan: string; url: string };

export type GuardarPlanResult =
  | { ok: true; planId: string; envio?: EnvioPlan }
  | { ok: false; message: string; errores?: string[] };

const nuevoCodigo = () => randomBytes(18).toString("base64url");

export const urlPlan = async (codigo: string) => absoluteUrl(`/mi-plan/${codigo}`);

/**
 * El link personal del alumno. Si todavía no tiene, se crea. Antes se comprueba con la sesión
 * del profe que lo puede ver; el código lo guarda el servidor (el panel no edita esa columna).
 */
async function asegurarCodigo(alumnoId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data: alumno } = await supabase.from("alumnos").select("plan_codigo").eq("id", alumnoId).maybeSingle();
  if (!alumno) return null;
  if (alumno.plan_codigo) return alumno.plan_codigo;
  return guardarCodigo(alumnoId);
}

async function guardarCodigo(alumnoId: string): Promise<string | null> {
  const admin = createAdminClient();
  if (!admin) {
    console.error("[planes] Falta SUPABASE_SECRET_KEY: no se puede crear el link del alumno.");
    return null;
  }
  const codigo = nuevoCodigo();
  const { error } = await admin.from("alumnos").update({ plan_codigo: codigo }).eq("id", alumnoId);
  if (error) {
    console.error("[planes] No se pudo guardar el link del alumno:", error.message);
    return null;
  }
  return codigo;
}

/** Datos para el mensaje de WhatsApp de un plan. */
async function datosEnvio(alumnoId: string, planNombre: string): Promise<EnvioPlan | null> {
  const codigo = await asegurarCodigo(alumnoId);
  if (!codigo) return null;
  const supabase = await createClient();
  const { data: alumno } = await supabase.from("alumnos").select("nombre, whatsapp").eq("id", alumnoId).maybeSingle();
  if (!alumno) return null;
  return { alumno: alumno.nombre, whatsapp: alumno.whatsapp, plan: planNombre, url: await urlPlan(codigo) };
}

/**
 * Guarda el plan entero (crea si no hay planId). Con enviar = true queda visible en el link
 * del alumno y devuelve los datos del mensaje de WhatsApp.
 */
export async function guardarPlan(
  alumnoId: string,
  planId: string | null,
  datos: PlanDatos,
  enviar: boolean,
): Promise<GuardarPlanResult> {
  const profe = await getCurrentProfe();
  if (!idSchema.safeParse(alumnoId).success || (planId && !idSchema.safeParse(planId).success)) {
    return { ok: false, message: ERROR_GENERAL };
  }

  const parsed = planSchema.safeParse(datos);
  if (!parsed.success) {
    return { ok: false, message: "Revisá el plan:", errores: [...new Set(parsed.error.issues.map((i) => describir(i, datos)))] };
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
      .insert({ ...cambios, alumno_id: alumnoId, creado_por: profe.id })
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
  const codigo = await guardarCodigo(alumnoId);
  if (!codigo) return { ok: false, message: "No pudimos cambiar el link. Probá de nuevo en unos minutos." };
  refresh();
  return { ok: true };
}

/** Pasa un error de validación a algo legible: "Semana 2 · sesión 1: Escribí el trabajo de la sesión." */
function describir(issue: z.core.$ZodIssue, datos: PlanDatos) {
  const [campo, i, sub, j] = issue.path;
  if (campo !== "semanas" || typeof i !== "number") return issue.message;
  const donde = `Semana ${i + 1}`;
  if (sub === "sesiones" && typeof j === "number") {
    const tipo = datos.semanas[i]?.sesiones[j]?.tipo;
    return `${donde} · sesión ${j + 1}${tipo ? ` (${tipo})` : ""}: ${issue.message}`;
  }
  return `${donde}: ${issue.message}`;
}
