import type { Database } from "@/lib/supabase/database.types";

export type Modalidad = Database["public"]["Enums"]["alumno_modalidad"];
export type EstadoAlumno = Database["public"]["Enums"]["alumno_estado"];
export type AlumnoRow = Database["public"]["Tables"]["alumnos"]["Row"];

export const MODALIDADES: Record<Modalidad, { label: string; detalle: string }> = {
  distancia: { label: "A distancia", detalle: "Plan por la app" },
  presencial: { label: "Presencial", detalle: "Clases en la pista" },
};

export const ESTADOS: Record<EstadoAlumno, { label: string; className: string }> = {
  nuevo: { label: "Nuevo", className: "bg-[#DCE8F6] text-[#1D4A7A]" },
  en_contacto: { label: "En contacto", className: "bg-[#ECE3F4] text-[#4A2A73]" },
  activo: { label: "Activo", className: "bg-[#E1F0E8] text-[#1B5238]" },
  pausado: { label: "En pausa", className: "bg-[#FBEACB] text-[#6E4300]" },
  baja: { label: "De baja", className: "bg-[#F1E8EB] text-muted-foreground" },
  descartado: { label: "Descartado", className: "bg-[#F1E8EB] text-muted-foreground" },
};

/** Estados de quien ya es alumno, y de quien llegó por el link y todavía no lo es. */
export const ESTADOS_ALUMNO = ["activo", "pausado", "baja"] as const satisfies EstadoAlumno[];
export const ESTADOS_INTERESADO = ["nuevo", "en_contacto", "descartado"] as const satisfies EstadoAlumno[];
export type EstadoInteresado = (typeof ESTADOS_INTERESADO)[number];
export const esInteresado = (estado: EstadoAlumno): estado is EstadoInteresado =>
  (ESTADOS_INTERESADO as readonly string[]).includes(estado);

/** Para listas de alumnos (no interesados): la base garantiza que un alumno tiene modalidad. */
export const tieneModalidad = <T extends { modalidad: Modalidad | null }>(a: T): a is T & { modalidad: Modalidad } =>
  a.modalidad !== null;

/** Etiqueta de la modalidad; quien llega por el link puede no haberla elegido. */
export const modalidadTexto = (m: Modalidad | null) => (m ? MODALIDADES[m].label : "No sabe");

// Datos que pide el equipo (formulario de /sumate y ficha del alumno). Se guardan por valor.

/** Las mismas opciones de experiencia del formulario de contacto. Se guarda la etiqueta. */
export const EXPERIENCIAS = [
  "Estoy empezando",
  "Corro hace menos de un año",
  "Corro hace más de un año",
  "Compito regularmente",
] as const;

export const DISTANCIAS_MARCA = ["3 km", "5 km", "10 km", "15 km", "21 km", "42 km"] as const;
export type Marca = { distancia: string; tiempo: string };

/** Lee mejores_marcas (jsonb) sin confiar en su forma. */
export function leerMarcas(valor: unknown): Marca[] {
  if (!Array.isArray(valor)) return [];
  return valor.flatMap((m) =>
    m && typeof m === "object" && typeof m.distancia === "string" && typeof m.tiempo === "string"
      ? [{ distancia: m.distancia, tiempo: m.tiempo }]
      : [],
  );
}

/** "51:10", "1:45:30" o "24:05": minutos y segundos, con horas opcionales. */
export const TIEMPO_MARCA = /^(\d{1,2}:)?[0-5]?\d:[0-5]\d$/;

/**
 * Pone los ":" mientras se escribe un tiempo, de derecha a izquierda como un cronómetro:
 * "243" → "2:43", "2430" → "24:30", "14530" → "1:45:30". Así alcanza con el teclado
 * numérico del celular, que no tiene ":".
 */
export function formatearTiempo(texto: string): string {
  const d = texto.replace(/\D/g, "").slice(0, 6);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, -2)}:${d.slice(-2)}`;
  return `${d.slice(0, -4)}:${d.slice(-4, -2)}:${d.slice(-2)}`;
}

/** Para el onChange de un campo de tiempo sin estado propio. */
export function alEscribirTiempo(event: { currentTarget: HTMLInputElement }) {
  const formateado = formatearTiempo(event.currentTarget.value);
  if (formateado !== event.currentTarget.value) event.currentTarget.value = formateado;
}

export const REGISTROS = {
  reloj: "Reloj",
  celular: "Celular",
  app: "App",
  no_registra: "No registro",
} as const;
export type Registro = keyof typeof REGISTROS;

export const LUGARES = {
  pista: "Pista",
  plaza: "Plaza o parque",
  calle: "Calle",
  cinta: "Cinta",
  otro: "Otro",
} as const;
export type LugarTipo = keyof typeof LUGARES;

export const LUGAR_MEDIDO = { si: "Sí", no: "No", no_se: "No sé" } as const;
export type LugarMedido = keyof typeof LUGAR_MEDIDO;

export const APTO_MEDICO = { si: "Sí", no: "No", tramitando: "Lo está tramitando" } as const;
export type AptoMedico = keyof typeof APTO_MEDICO;

/** Veces por semana: 6 quiere decir "6 o más". */
export const VECES_POR_SEMANA = [1, 2, 3, 4, 5, 6] as const;
export const vecesTexto = (n: number | null) => (n == null ? null : n >= 6 ? "6 o más por semana" : `${n} por semana`);

/** Busca la etiqueta de un valor guardado; si no la conoce, muestra el valor. */
export const etiqueta = <T extends Record<string, string>>(opciones: T, valor: string | null) =>
  valor == null ? null : ((opciones as Record<string, string>)[valor] ?? valor);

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
