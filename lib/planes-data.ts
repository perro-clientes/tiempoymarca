import "server-only";
import { nombreCompleto } from "@/lib/alumnos";
import { hoyArgentina, leerSemanas, type DiasModo } from "@/lib/planes";
import { createClient } from "@/lib/supabase/server";

/** Las guías para elegir en cada sesión. */
export async function guiasParaElegir() {
  const supabase = await createClient();
  const { data } = await supabase.from("guias").select("id, titulo").order("orden").order("titulo");
  return data ?? [];
}

/** Planes que el profe puede usar de base (de este alumno primero, después los de sus otros alumnos). */
export async function planesCopiables(alumnoId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("planes")
    .select("id, nombre, alumno_id, dias_modo, semanas, alumnos(nombre, apellido)")
    .order("updated_at", { ascending: false })
    .limit(60);
  return (data ?? [])
    .map((p) => ({
      id: p.id,
      propio: p.alumno_id === alumnoId,
      etiqueta: `${p.alumnos ? nombreCompleto(p.alumnos) : "Otro alumno"} · ${p.nombre}`,
      dias_modo: (p.dias_modo === "fijos" ? "fijos" : "libres") as DiasModo,
      semanas: leerSemanas(p.semanas),
    }))
    .filter((p) => p.semanas.length)
    .sort((a, b) => Number(b.propio) - Number(a.propio));
}

/** El próximo lunes (o hoy, si es lunes). */
export function proximoLunes() {
  const hoy = hoyArgentina();
  const d = new Date(`${hoy}T00:00:00Z`);
  const faltan = (8 - d.getUTCDay()) % 7;
  d.setUTCDate(d.getUTCDate() + faltan);
  return d.toISOString().slice(0, 10);
}
