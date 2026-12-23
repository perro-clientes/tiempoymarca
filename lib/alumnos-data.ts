import "server-only";
import { ESTADOS_ALUMNO } from "@/lib/alumnos";
import { createClient } from "@/lib/supabase/server";

export type ProfeOpcion = { id: string; nombre: string };

type ProfeFila = { id: string; email: string | null; nombre: string | null; apellido: string | null };
const nombreDe = (p: ProfeFila) => [p.nombre, p.apellido].filter(Boolean).join(" ") || p.email || "";

/** Profes activos que ya aceptaron la invitación: los que se pueden asignar a un alumno. */
export async function profesAsignables(): Promise<ProfeOpcion[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profes")
    .select("id, email, nombre, apellido")
    .eq("activo", true)
    .eq("invitacion_pendiente", false);
  if (error) console.error("[alumnos] No se pudieron leer los profes:", error.message);
  return (data ?? [])
    .map((p) => ({ id: p.id, nombre: nombreDe(p) }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

/** Nombres de todos los profes (también los de baja), para mostrar quién tiene cada alumno. */
export async function nombresDeProfes(): Promise<Map<string, string>> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("profes").select("id, email, nombre, apellido");
  if (error) console.error("[alumnos] No se pudieron leer los profes:", error.message);
  return new Map((data ?? []).map((p) => [p.id, nombreDe(p)]));
}

/** Cuántos hay en cada pestaña de Alumnos: alumnos actuales e interesados sin cerrar. */
export async function cantidadesPestanas() {
  const supabase = await createClient();
  const [alumnos, interesados] = await Promise.all([
    supabase
      .from("alumnos")
      .select("id", { count: "exact", head: true })
      .in("estado", ESTADOS_ALUMNO.filter((e) => e !== "baja")),
    supabase.from("alumnos").select("id", { count: "exact", head: true }).in("estado", ["nuevo", "en_contacto"]),
  ]);
  return { alumnos: alumnos.count ?? 0, interesados: interesados.count ?? 0 };
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Un alumno con los ids de sus profes, o null si no existe o este profe no lo puede ver. */
export async function leerAlumno(id: string) {
  if (!uuid.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("alumnos").select("*, alumno_profes(profe_id)").eq("id", id).maybeSingle();
  if (error) console.error("[alumnos] No se pudo leer el alumno:", error.message);
  if (!data) return null;
  const { alumno_profes, ...alumno } = data;
  return { ...alumno, profeIds: alumno_profes.map((ap) => ap.profe_id) };
}
