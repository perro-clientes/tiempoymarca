"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentProfe } from "@/lib/auth/profe";
import { ESTADOS_ALUMNO } from "@/lib/alumnos";
import { describirErrores, planSchema, plantillaSchema, type PlanDatos, type PlantillaDatos } from "@/lib/planes";
import { datosEnvio, type EnvioPlan } from "@/lib/planes-server";
import { createClient } from "@/lib/supabase/server";

const idSchema = z.uuid();
const ERROR_GENERAL = "No pudimos guardar la plantilla. Probá de nuevo en unos minutos.";

export type GuardarPlantillaResult =
  | { ok: true; plantillaId: string }
  | { ok: false; message: string; errores?: string[] };

/** Crea (sin id) o edita una plantilla. Editar: solo quien la creó o el admin (lo controla la base). */
export async function guardarPlantilla(id: string | null, datos: PlantillaDatos): Promise<GuardarPlantillaResult> {
  const profe = await getCurrentProfe();
  if (id && !idSchema.safeParse(id).success) return { ok: false, message: ERROR_GENERAL };
  const parsed = plantillaSchema.safeParse(datos);
  if (!parsed.success) return { ok: false, message: "Revisá la plantilla:", errores: describirErrores(parsed.error, datos) };

  const supabase = await createClient();
  if (id) {
    const { data, error } = await supabase.from("plantillas").update(parsed.data).eq("id", id).select("id");
    if (error || !data?.length) {
      console.error("[plantillas] No se pudo guardar:", error?.message ?? "sin permiso o no existe");
      return { ok: false, message: error ? ERROR_GENERAL : "Solo quien armó la plantilla (o el admin) la puede cambiar. Guardá una copia tuya." };
    }
    return { ok: true, plantillaId: id };
  }
  const { data, error } = await supabase
    .from("plantillas")
    .insert({ ...parsed.data, creado_por: profe.id })
    .select("id")
    .single();
  if (error || !data) {
    console.error("[plantillas] No se pudo crear:", error?.message);
    return { ok: false, message: ERROR_GENERAL };
  }
  return { ok: true, plantillaId: data.id };
}

export async function borrarPlantilla(id: string): Promise<{ ok: false; message: string } | undefined> {
  await getCurrentProfe();
  if (!idSchema.safeParse(id).success) return { ok: false, message: ERROR_GENERAL };
  const supabase = await createClient();
  const { data, error } = await supabase.from("plantillas").delete().eq("id", id).select("id");
  if (error || !data?.length) {
    console.error("[plantillas] No se pudo borrar:", error?.message ?? "sin permiso o no existe");
    return { ok: false, message: "No pudimos borrar la plantilla. Solo la borra quien la armó o el admin." };
  }
  redirect("/panel/planes");
}

export type Asignacion = { alumnoId: string; nombre: string; planId: string; envio: EnvioPlan | null };
export type AsignarResult = { ok: true; asignaciones: Asignacion[]; sinLink: number } | { ok: false; message: string; errores?: string[] };

/**
 * Crea un plan para cada alumno elegido, copiando lo que está en el editor (la plantilla con
 * los cambios que se le hayan hecho). Cada alumno queda con su propia copia.
 */
export async function asignarPlantilla(input: {
  plantillaId: string | null;
  datos: Omit<PlanDatos, "desde">;
  desde: string;
  alumnoIds: string[];
  enviar: boolean;
}): Promise<AsignarResult> {
  const profe = await getCurrentProfe();
  const ids = [...new Set(input.alumnoIds)];
  if (!ids.length) return { ok: false, message: "Elegí al menos un alumno." };
  if (ids.length > 100 || !ids.every((x) => idSchema.safeParse(x).success)) return { ok: false, message: "Revisá los alumnos elegidos." };
  if (input.plantillaId && !idSchema.safeParse(input.plantillaId).success) return { ok: false, message: "No encontramos la plantilla." };

  const datos = { ...input.datos, desde: input.desde };
  const parsed = planSchema.safeParse(datos);
  if (!parsed.success) return { ok: false, message: "Revisá el plan:", errores: describirErrores(parsed.error, datos) };
  const d = parsed.data;

  // Solo alumnos que este profe ve (el admin, todos) y que no están de baja.
  const supabase = await createClient();
  const { data: alumnos, error: errorAlumnos } = await supabase
    .from("alumnos")
    .select("id, nombre")
    .in("id", ids)
    .in("estado", ESTADOS_ALUMNO.filter((e) => e !== "baja"));
  if (errorAlumnos || !alumnos?.length) {
    if (errorAlumnos) console.error("[plantillas] No se pudieron leer los alumnos:", errorAlumnos.message);
    return { ok: false, message: "No encontramos a los alumnos elegidos." };
  }

  const ahora = new Date().toISOString();
  const { data: planes, error } = await supabase
    .from("planes")
    .insert(
      alumnos.map((a) => ({
        alumno_id: a.id,
        creado_por: profe.id,
        plantilla_id: input.plantillaId,
        nombre: d.nombre,
        desde: d.desde,
        dias_modo: d.dias_modo,
        // Ids nuevos en cada copia, para que las sesiones de cada alumno sean únicas.
        semanas: d.semanas.map((s) => ({
          ...s,
          id: crypto.randomUUID(),
          sesiones: s.sesiones.map((x) => ({ ...x, id: crypto.randomUUID() })),
        })),
        estado: input.enviar ? "enviado" : "borrador",
        enviado_at: input.enviar ? ahora : null,
      })),
    )
    .select("id, alumno_id");
  if (error || !planes) {
    console.error("[plantillas] No se pudieron crear los planes:", error?.message);
    return { ok: false, message: "No pudimos crear los planes. Probá de nuevo en unos minutos." };
  }

  const nombres = new Map(alumnos.map((a) => [a.id, a.nombre]));
  const asignaciones = await Promise.all(
    planes.map(async (p) => ({
      alumnoId: p.alumno_id,
      nombre: nombres.get(p.alumno_id) ?? "",
      planId: p.id,
      envio: input.enviar ? await datosEnvio(p.alumno_id, d.nombre) : null,
    })),
  );
  asignaciones.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  return { ok: true, asignaciones, sinLink: input.enviar ? asignaciones.filter((a) => !a.envio).length : 0 };
}
