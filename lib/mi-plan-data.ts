import "server-only";
import { cache } from "react";
import { esInteresado } from "@/lib/alumnos";
import type { Guia } from "@/lib/guias";
import { leerSemanas, planVigente, type DiasModo, type Semana } from "@/lib/planes";
import { createAdminClient } from "@/lib/supabase/admin";

const CODIGO = /^[A-Za-z0-9_-]{20,40}$/;

export type MiPlan = {
  alumno: { nombre: string };
  plan: { nombre: string; desde: string; dias_modo: DiasModo; semanas: Semana[] } | null;
  guias: Guia[];
};

/**
 * Lo que ve el alumno en /mi-plan/<codigo>: su plan vigente y las guías del equipo.
 * Lo lee el servidor con la clave secreta (el alumno no tiene sesión). Null si el código no existe
 * o el alumno está de baja.
 */
export const leerMiPlan = cache(async (codigo: string): Promise<MiPlan | null> => {
  if (!CODIGO.test(codigo)) return null;
  const admin = createAdminClient();
  if (!admin) {
    console.error("[mi-plan] Falta SUPABASE_SECRET_KEY: el link no puede leer el plan.");
    return null;
  }
  const { data: alumno, error } = await admin.from("alumnos").select("id, nombre, estado").eq("plan_codigo", codigo).maybeSingle();
  if (error) console.error("[mi-plan] No se pudo leer el alumno:", error.message);
  if (!alumno || alumno.estado === "baja" || esInteresado(alumno.estado)) return null;

  const [{ data: planes, error: errorPlanes }, { data: guias }] = await Promise.all([
    admin.from("planes").select("id, nombre, desde, dias_modo, semanas, estado").eq("alumno_id", alumno.id).eq("estado", "enviado"),
    admin.from("guias").select("id, titulo, contenido").order("orden").order("titulo"),
  ]);
  if (errorPlanes) console.error("[mi-plan] No se pudieron leer los planes:", errorPlanes.message);

  const vigente = planVigente(planes ?? []);
  return {
    alumno: { nombre: alumno.nombre },
    plan: vigente
      ? {
          nombre: vigente.nombre,
          desde: vigente.desde,
          dias_modo: vigente.dias_modo === "fijos" ? "fijos" : "libres",
          semanas: leerSemanas(vigente.semanas),
        }
      : null,
    guias: guias ?? [],
  };
});
