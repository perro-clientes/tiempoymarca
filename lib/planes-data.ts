import "server-only";
import type { AlumnoOpcion } from "@/components/panel/planes/asignar-plantilla";
import type { PlanCopiable } from "@/components/panel/planes/plan-editor";
import { ESTADOS_ALUMNO, nombreCompleto } from "@/lib/alumnos";
import { leerSemanas, type DiasModo } from "@/lib/planes";
import { createClient } from "@/lib/supabase/server";

export { proximoLunes } from "@/lib/planes";

const diasModo = (v: string): DiasModo => (v === "fijos" ? "fijos" : "libres");

/** Las guías para elegir en cada sesión. */
export async function guiasParaElegir() {
  const supabase = await createClient();
  const { data } = await supabase.from("guias").select("id, titulo").order("orden").order("titulo");
  return data ?? [];
}

/**
 * Lo que se puede usar de base para un plan o una plantilla: primero las plantillas del equipo,
 * después los planes de este alumno y los de los demás alumnos que ve el profe.
 */
export async function planesCopiables(alumnoId: string | null, sinPlantilla?: string): Promise<PlanCopiable[]> {
  const supabase = await createClient();
  const [{ data: plantillas }, { data: planes }] = await Promise.all([
    supabase.from("plantillas").select("id, nombre, dias_modo, semanas").order("nombre").limit(200),
    supabase
      .from("planes")
      .select("id, nombre, alumno_id, dias_modo, semanas, alumnos(nombre, apellido)")
      .order("updated_at", { ascending: false })
      .limit(60),
  ]);

  const deLaPlantilla: PlanCopiable[] = (plantillas ?? [])
    .filter((p) => p.id !== sinPlantilla)
    .map((p) => ({ id: p.id, etiqueta: p.nombre, grupo: "Plantillas", plantillaId: p.id, dias_modo: diasModo(p.dias_modo), semanas: leerSemanas(p.semanas) }));

  const dePlanes: PlanCopiable[] = (planes ?? []).map((p) => {
    const propio = p.alumno_id === alumnoId;
    return {
      id: p.id,
      etiqueta: propio ? p.nombre : `${p.alumnos ? nombreCompleto(p.alumnos) : "Otro alumno"} · ${p.nombre}`,
      grupo: propio ? "Planes de este alumno" : "Planes de otros alumnos",
      plantillaId: null,
      dias_modo: diasModo(p.dias_modo),
      semanas: leerSemanas(p.semanas),
    };
  });
  dePlanes.sort((a, b) => Number(b.grupo === "Planes de este alumno") - Number(a.grupo === "Planes de este alumno"));

  return [...deLaPlantilla, ...dePlanes].filter((c) => c.semanas.length);
}

/** Alumnos a los que este profe puede asignar un plan (el admin, todos), sin los de baja. */
export async function alumnosParaAsignar(): Promise<AlumnoOpcion[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("alumnos")
    .select("id, nombre, apellido, modalidad")
    .in("estado", ESTADOS_ALUMNO.filter((e) => e !== "baja"))
    .order("nombre")
    .order("apellido");
  if (error) console.error("[plantillas] No se pudieron leer los alumnos:", error.message);
  return (data ?? []).map((a) => ({ id: a.id, nombre: nombreCompleto(a), modalidad: a.modalidad }));
}
