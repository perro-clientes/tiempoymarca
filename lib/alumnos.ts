import type { Database } from "@/lib/supabase/database.types";

export type Modalidad = Database["public"]["Enums"]["alumno_modalidad"];
export type EstadoAlumno = Database["public"]["Enums"]["alumno_estado"];
export type AlumnoRow = Database["public"]["Tables"]["alumnos"]["Row"];

export const MODALIDADES: Record<Modalidad, { label: string; detalle: string }> = {
  distancia: { label: "A distancia", detalle: "Plan por la app" },
  presencial: { label: "Presencial", detalle: "Clases en la pista" },
};

export const ESTADOS: Record<EstadoAlumno, { label: string; className: string }> = {
  activo: { label: "Activo", className: "bg-[#E1F0E8] text-[#1B5238]" },
  pausado: { label: "En pausa", className: "bg-[#FBEACB] text-[#6E4300]" },
  baja: { label: "De baja", className: "bg-[#F1E8EB] text-muted-foreground" },
};

/** Días de la semana: 1 es lunes y 7 es domingo, como en la base. */
export const DIAS = [
  { value: 1, corto: "Lu", largo: "lunes" },
  { value: 2, corto: "Ma", largo: "martes" },
  { value: 3, corto: "Mi", largo: "miércoles" },
  { value: 4, corto: "Ju", largo: "jueves" },
  { value: 5, corto: "Vi", largo: "viernes" },
  { value: 6, corto: "Sá", largo: "sábado" },
  { value: 7, corto: "Do", largo: "domingo" },
] as const;

/** "Lu, Mi y Vi". */
export function diasTexto(dias: number[]) {
  const nombres = DIAS.filter((d) => dias.includes(d.value)).map((d) => d.corto);
  if (nombres.length <= 1) return nombres.join("");
  return `${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)}`;
}

export const nombreCompleto = (a: { nombre: string; apellido: string }) => `${a.nombre} ${a.apellido}`;

const TZ = "America/Argentina/Buenos_Aires";

/** Fecha guardada como "2026-11-30" → "30 nov 2026". Se lee como fecha local, sin corrimiento de zona. */
export function fechaCorta(fecha: string | null) {
  if (!fecha) return null;
  const [y, m, d] = fecha.split("-").map(Number);
  return new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(y, m - 1, d)))
    .replace(/\./g, "");
}

/** Edad en años a partir de "1990-05-12", con la fecha de hoy en Argentina. */
export function edad(fechaNacimiento: string | null) {
  if (!fechaNacimiento) return null;
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
  const [hy, hm, hd] = hoy.split("-").map(Number);
  const [y, m, d] = fechaNacimiento.split("-").map(Number);
  return hy - y - (hm < m || (hm === m && hd < d) ? 1 : 0);
}
