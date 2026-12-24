import { z } from "zod";

// Planes de entrenamiento: tipos, validación y cálculos que comparten el panel,
// la página del alumno (/mi-plan) y el PDF. Se usa igual en el cliente y en el servidor.

export type DiasModo = "libres" | "fijos";

export type Sesion = {
  id: string;
  /** 1 a 7. Días libres: Día I… Día VII. Días fijos: lunes a domingo. */
  dia: number;
  /** Lo que escriben arriba en la tabla: Pasadas, Fondo, Cinta - Trote… */
  tipo: string;
  /** El trabajo, con la notación de siempre: 3km EC + 10x400 (400 trote) + 2km VC */
  trabajo: string;
  /** La indicación de ritmo o intensidad (la fila azul). */
  indicacion: string;
  km: number | null;
  guia_id: string | null;
};

export type Semana = { id: string; nota: string; sesiones: Sesion[] };

/** Sugerencias para el tipo de sesión, tomadas de los planes que ya mandan los profes. */
export const TIPOS_SESION = [
  "Pasadas",
  "Trote",
  "Tempo",
  "Subidas",
  "Fondo",
  "Cambios de ritmo",
  "Cinta - Trote",
  "Cinta - Cambios",
];

const ROMANOS = ["I", "II", "III", "IV", "V", "VI", "VII"];
const DIAS_SEMANA = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

export function diaTexto(modo: DiasModo, dia: number) {
  return modo === "fijos" ? (DIAS_SEMANA[dia - 1] ?? `Día ${dia}`) : `Día ${ROMANOS[dia - 1] ?? dia}`;
}

export function opcionesDia(modo: DiasModo) {
  return Array.from({ length: 7 }, (_, i) => ({ valor: i + 1, label: diaTexto(modo, i + 1) }));
}

export const MAX_SEMANAS = 16;
export const MAX_SESIONES = 7;

const texto = (max: number, label: string) => z.string().trim().max(max, `${label} puede tener hasta ${max} caracteres.`);

export const sesionSchema = z.object({
  id: z.uuid(),
  dia: z.number().int().min(1).max(7),
  tipo: texto(40, "El tipo"),
  trabajo: texto(500, "El trabajo").min(1, "Escribí el trabajo de la sesión."),
  indicacion: texto(300, "La indicación"),
  km: z.number().min(0).max(100, "Revisá los km.").nullable(),
  guia_id: z.uuid().nullable(),
});

export const semanaSchema = z.object({
  id: z.uuid(),
  nota: texto(300, "La nota"),
  sesiones: z.array(sesionSchema).max(MAX_SESIONES, `Una semana puede tener hasta ${MAX_SESIONES} sesiones.`),
});

const fechaValida = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

export const planSchema = z.object({
  nombre: z.string().trim().min(1, "Poné un nombre al plan, por ejemplo Enero 2027.").max(60, "Usá hasta 60 caracteres."),
  desde: z.string().refine(fechaValida, "Elegí la fecha en que empieza."),
  dias_modo: z.enum(["libres", "fijos"]),
  semanas: z
    .array(semanaSchema)
    .min(1, "El plan necesita al menos una semana.")
    .max(MAX_SEMANAS, `Un plan puede tener hasta ${MAX_SEMANAS} semanas.`),
});

export type PlanDatos = z.infer<typeof planSchema>;

/** Una plantilla: como un plan, pero sin fecha (las semanas son Semana 1, 2…) y con una descripción. */
export const plantillaSchema = planSchema.omit({ desde: true }).extend({
  descripcion: z.string().trim().max(300, "La descripción puede tener hasta 300 caracteres."),
});

export type PlantillaDatos = z.infer<typeof plantillaSchema>;

/** Pasa los errores de validación a algo legible: "Semana 2 · sesión 1 (Pasadas): Escribí el trabajo…". */
export function describirErrores(error: z.ZodError, datos: { semanas: Semana[] }) {
  const lista = error.issues.map((issue) => {
    const [campo, i, sub, j] = issue.path;
    if (campo !== "semanas" || typeof i !== "number") return issue.message;
    const donde = `Semana ${i + 1}`;
    if (sub === "sesiones" && typeof j === "number") {
      const tipo = datos.semanas[i]?.sesiones[j]?.tipo;
      return `${donde} · sesión ${j + 1}${tipo ? ` (${tipo})` : ""}: ${issue.message}`;
    }
    return `${donde}: ${issue.message}`;
  });
  return [...new Set(lista)];
}

/** Lee las semanas guardadas en la base. Si algo no cierra, se descarta en vez de romper la página. */
export function leerSemanas(valor: unknown): Semana[] {
  const parsed = z.array(semanaSchema).safeParse(valor);
  if (!parsed.success) return [];
  return parsed.data.map((s) => ({ ...s, sesiones: ordenar(s.sesiones) }));
}

export function ordenar(sesiones: Sesion[]) {
  return [...sesiones].sort((a, b) => a.dia - b.dia);
}

// ——— Fechas (siempre "AAAA-MM-DD", calculadas en UTC para no correrse por la zona horaria) ———

export function hoyArgentina() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
}

function sumarDias(fecha: string, dias: number) {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

const ddmm = (fecha: string) => `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}`;

/** "21/12 al 27/12" para la semana número i (desde 0). */
export function rangoSemana(desde: string, i: number) {
  const inicio = sumarDias(desde, i * 7);
  return `${ddmm(inicio)} al ${ddmm(sumarDias(inicio, 6))}`;
}

/** El próximo lunes (o hoy, si es lunes), para proponer cuándo empieza un plan. */
export function proximoLunes(hoy = hoyArgentina()) {
  const d = new Date(`${hoy}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + ((8 - d.getUTCDay()) % 7));
  return d.toISOString().slice(0, 10);
}

export function finDelPlan(desde: string, cantidadSemanas: number) {
  return sumarDias(desde, Math.max(1, cantidadSemanas) * 7 - 1);
}

/** La semana que toca hoy (desde 0), dentro del plan. */
export function semanaDeHoy(desde: string, cantidadSemanas: number, hoy = hoyArgentina()) {
  const dias = Math.floor((Date.parse(`${hoy}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86_400_000);
  return Math.min(Math.max(Math.floor(dias / 7), 0), Math.max(cantidadSemanas - 1, 0));
}

/**
 * El plan que ve el alumno en su link: el último enviado que ya empezó.
 * Si todos empiezan más adelante, el más próximo.
 */
export function planVigente<T extends { desde: string; estado: string }>(planes: T[], hoy = hoyArgentina()): T | null {
  const enviados = planes.filter((p) => p.estado === "enviado");
  const empezados = enviados.filter((p) => p.desde <= hoy).sort((a, b) => b.desde.localeCompare(a.desde));
  if (empezados[0]) return empezados[0];
  return enviados.sort((a, b) => a.desde.localeCompare(b.desde))[0] ?? null;
}

export function kmSemana(semana: Semana) {
  const total = semana.sesiones.reduce((suma, s) => suma + (s.km ?? 0), 0);
  return Math.round(total * 10) / 10;
}

export function kmTexto(km: number) {
  return `${String(km).replace(".", ",")} km`;
}

// ——— Lo que cambió respecto a la semana anterior (lo que hoy marcan en rosa a mano) ———

export type Tramo = { texto: string; cambio: boolean };

/**
 * Parte el texto en palabras y marca las que no estaban en la sesión equivalente de la semana
 * anterior (misma posición). Sin semana anterior, no marca nada.
 */
export function marcarCambios(actual: string, anterior: string | undefined): Tramo[] {
  if (anterior === undefined) return [{ texto: actual, cambio: false }];
  const previas = new Map<string, number>();
  for (const p of palabras(anterior)) previas.set(p, (previas.get(p) ?? 0) + 1);
  const tramos: Tramo[] = [];
  for (const parte of actual.split(/(\s+)/)) {
    if (!parte) continue;
    let cambio = false;
    if (parte.trim()) {
      const clave = normalizar(parte);
      const quedan = previas.get(clave) ?? 0;
      if (quedan > 0) previas.set(clave, quedan - 1);
      cambio = quedan === 0;
    }
    // Junta las palabras seguidas con el mismo estado (los espacios van con lo que no cambió).
    const ultimo = tramos.at(-1);
    if (ultimo && ultimo.cambio === cambio) ultimo.texto += parte;
    else tramos.push({ texto: parte, cambio });
  }
  return tramos;
}

const normalizar = (palabra: string) => palabra.toLowerCase();
const palabras = (t: string) => t.split(/\s+/).filter(Boolean).map(normalizar);

/** La sesión de la semana anterior en la misma posición, para comparar. */
export function sesionAnterior(semanas: Semana[], i: number, j: number): Sesion | undefined {
  return i > 0 ? semanas[i - 1]?.sesiones[j] : undefined;
}

// ——— Mensaje para mandar el plan por WhatsApp ———

export function mensajePlan({ nombre, plan, url }: { nombre: string; plan: string; url: string }) {
  return `¡Hola ${nombre}! Ya tenés tu plan "${plan}" 💪\nLo ves acá: ${url}\n\nCualquier pregunta me avisás.`;
}
