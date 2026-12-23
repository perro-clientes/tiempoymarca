"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentProfe } from "@/lib/auth/profe";
import { esInteresado, type EstadoAlumno, type EstadoInteresado } from "@/lib/alumnos";
import { camposCorredor, leerCamposCorredor } from "@/lib/alumnos-campos";
import { BUCKET_APTOS } from "@/lib/apto";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Alumnos. Usan la sesión del profe: la base decide qué puede ver y cambiar cada uno
// (el admin, todo; el resto, solo los datos de sus alumnos). Acá se valida y se dan mensajes claros.

export type AlumnoFieldErrors = Partial<Record<
  "nombre" | "apellido" | "whatsapp" | "email" | "fecha_nacimiento" | "empezo_el" | "modalidad" | "objetivo" |
  "fecha_objetivo" | "experiencia" | "km_semanales" | "lesiones" | "notas_equipo" | "profes" |
  "veces_por_semana" | "mejores_marcas" | "registro" | "registro_detalle" | "lugar_tipo" | "lugar" |
  "lugar_medido" | "apto_medico",
  string
>>;

/** Lo que se escribió, para no perderlo cuando vuelve con error (React vacía el formulario al enviar). */
export type AlumnoValores = ReturnType<typeof leerFormulario> & { profes: string[] };

export type AlumnoFormState =
  | { status: "idle" }
  | { status: "error"; message: string; fieldErrors?: AlumnoFieldErrors; valores: AlumnoValores };

export type AlumnoActionResult = { ok: true } | { ok: false; message: string };

const ERROR_GENERAL = "No pudimos guardar los cambios. Probá de nuevo en unos minutos.";
const SOLO_ADMIN = "Solo el admin puede hacer este cambio.";

const texto = (max: number, label: string) =>
  z.string().trim().max(max, `${label} puede tener hasta ${max} caracteres.`);
const opcional = (max: number, label: string) => texto(max, label).transform((v) => v || null);
const fecha = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Revisá la fecha.")
  .transform((v) => v || null);

const alumnoSchema = z.object({
  nombre: texto(60, "El nombre").min(1, "Completá el nombre."),
  apellido: texto(60, "El apellido").min(1, "Completá el apellido."),
  whatsapp: opcional(30, "El WhatsApp"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .refine((v) => v === "" || z.email().safeParse(v).success, "Revisá el email.")
    .transform((v) => v || null),
  fecha_nacimiento: fecha,
  empezo_el: fecha,
  // Un interesado puede no tenerla todavía: eso se revisa abajo, según el estado.
  modalidad: z
    .union([z.literal(""), z.enum(["distancia", "presencial"], "Elegí la modalidad.")])
    .transform((v) => (v === "" ? null : v)),
  dias: z.array(z.coerce.number().int().min(1).max(7)).transform((d) => [...new Set(d)].sort()),
  objetivo: opcional(120, "El objetivo"),
  fecha_objetivo: fecha,
  experiencia: opcional(60, "Este campo"),
  km_semanales: z
    .string()
    .trim()
    .refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) <= 500), "Poné un número de 0 a 500.")
    .transform((v) => (v === "" ? null : Number(v))),
  lesiones: opcional(1000, "Este campo"),
  notas_equipo: opcional(2000, "Las notas"),
  ...camposCorredor,
});

const idSchema = z.uuid();

function leerFormulario(formData: FormData) {
  const s = (k: string) => String(formData.get(k) ?? "");
  return {
    nombre: s("nombre"),
    apellido: s("apellido"),
    whatsapp: s("whatsapp"),
    email: s("email"),
    fecha_nacimiento: s("fecha_nacimiento"),
    empezo_el: s("empezo_el"),
    modalidad: s("modalidad"),
    dias: formData.getAll("dias").map(String),
    objetivo: s("objetivo"),
    fecha_objetivo: s("fecha_objetivo"),
    experiencia: s("experiencia"),
    km_semanales: s("km_semanales"),
    lesiones: s("lesiones"),
    notas_equipo: s("notas_equipo"),
    ...leerCamposCorredor(formData),
  };
}

/** Alta (sin id) o edición (con id). Al terminar va a la ficha del alumno. */
export async function saveAlumno(_prev: AlumnoFormState, formData: FormData): Promise<AlumnoFormState> {
  const profe = await getCurrentProfe();
  const alumnoId = String(formData.get("id") ?? "") || null;
  const profesIds = formData.getAll("profes").map(String);
  const valores: AlumnoValores = { ...leerFormulario(formData), profes: profesIds };
  if (alumnoId && !idSchema.safeParse(alumnoId).success) return { status: "error", message: ERROR_GENERAL, valores };
  if (!alumnoId && !profe.esAdmin) return { status: "error", message: SOLO_ADMIN, valores };

  const supabase = await createClient();

  // Un interesado (llegó por el link) puede seguir sin modalidad y sin profe. Un alumno, no.
  let interesado = false;
  if (alumnoId) {
    const { data: actual } = await supabase.from("alumnos").select("estado").eq("id", alumnoId).maybeSingle();
    if (!actual) return { status: "error", message: "No encontramos a este alumno.", valores };
    interesado = esInteresado(actual.estado);
  }

  const parsed = alumnoSchema.safeParse(valores);
  const profesOk = profesIds.every((id) => idSchema.safeParse(id).success);
  const faltaModalidad = !interesado && parsed.success && parsed.data.modalidad === null;
  const faltaProfe = profe.esAdmin && !interesado && profesIds.length === 0;

  if (!parsed.success || !profesOk || faltaModalidad || faltaProfe) {
    const errors = parsed.success ? {} : z.flattenError(parsed.error).fieldErrors;
    const fieldErrors: AlumnoFieldErrors = Object.fromEntries(
      Object.entries(errors).map(([k, v]) => [k, (v as string[] | undefined)?.[0]]),
    );
    if (faltaModalidad) fieldErrors.modalidad = "Elegí la modalidad.";
    if (faltaProfe) fieldErrors.profes = "Asigná al menos un profe.";
    return { status: "error", message: "Revisá los campos marcados.", fieldErrors, valores };
  }

  // Lo que no corresponde a la modalidad no se guarda: en presencial entrena en la pista con el grupo.
  const datos = parsed.data;
  const registro =
    datos.modalidad === "presencial"
      ? { ...datos, km_semanales: null, lugar_tipo: [], lugar: null, lugar_medido: null }
      : datos;

  let id = alumnoId;

  if (id) {
    const { data, error } = await supabase.from("alumnos").update(registro).eq("id", id).select("id");
    if (error || !data?.length) {
      if (error) console.error("[alumnos] No se pudo editar:", error.message);
      return { status: "error", message: error ? ERROR_GENERAL : "No encontramos a este alumno.", valores };
    }
  } else {
    const { data, error } = await supabase
      .from("alumnos")
      .insert({ ...registro, modalidad: registro.modalidad, creado_por: profe.id })
      .select("id")
      .single();
    if (error || !data) {
      console.error("[alumnos] No se pudo crear:", error?.message);
      return { status: "error", message: ERROR_GENERAL, valores };
    }
    id = data.id;
  }

  // Profes asignados: solo los cambia el admin.
  if (profe.esAdmin) {
    const error = await sincronizarProfes(supabase, id, profesIds);
    if (error) {
      console.error("[alumnos] No se pudieron asignar los profes:", error);
      // En un alta el alumno ya existe: se sigue a su ficha, que avisa que no tiene profe.
      if (!alumnoId) redirect(`/panel/alumnos/${id}`);
      return {
        status: "error",
        message: "Guardamos los datos, pero no pudimos cambiar los profes. Probá de nuevo.",
        valores,
      };
    }
  }

  redirect(`/panel/alumnos/${id}`);
}

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function sincronizarProfes(supabase: Supabase, alumnoId: string, profesIds: string[]) {
  const quedan = [...new Set(profesIds)];
  const { data: actuales, error: readError } = await supabase
    .from("alumno_profes")
    .select("profe_id")
    .eq("alumno_id", alumnoId);
  if (readError) return readError.message;

  const actualesIds = (actuales ?? []).map((a) => a.profe_id);
  const sacar = actualesIds.filter((p) => !quedan.includes(p));
  const sumar = quedan.filter((p) => !actualesIds.includes(p));

  if (sacar.length > 0) {
    const { error } = await supabase.from("alumno_profes").delete().eq("alumno_id", alumnoId).in("profe_id", sacar);
    if (error) return error.message;
  }
  if (sumar.length > 0) {
    const { error } = await supabase
      .from("alumno_profes")
      .insert(sumar.map((profe_id) => ({ alumno_id: alumnoId, profe_id })));
    if (error) return error.message;
  }
  return null;
}

export async function setEstadoAlumno(alumnoId: string, estado: EstadoAlumno): Promise<AlumnoActionResult> {
  const profe = await getCurrentProfe();
  if (!profe.esAdmin) return { ok: false, message: SOLO_ADMIN };
  if (!idSchema.safeParse(alumnoId).success) return { ok: false, message: ERROR_GENERAL };

  const supabase = await createClient();
  const { error } = await supabase.from("alumnos").update({ estado }).eq("id", alumnoId);
  if (error) {
    console.error("[alumnos] No se pudo cambiar el estado:", error.message);
    return { ok: false, message: ERROR_GENERAL };
  }
  refresh();
  return { ok: true };
}

/** Elimina para siempre a un alumno de baja. Hay que escribir su nombre completo para confirmar. */
export async function deleteAlumno(alumnoId: string, nombreConfirmado: string): Promise<AlumnoActionResult> {
  const profe = await getCurrentProfe();
  if (!profe.esAdmin) return { ok: false, message: SOLO_ADMIN };
  if (!idSchema.safeParse(alumnoId).success) return { ok: false, message: ERROR_GENERAL };

  const supabase = await createClient();
  const { data: alumno } = await supabase
    .from("alumnos")
    .select("nombre, apellido, estado, apto_medico_archivo")
    .eq("id", alumnoId)
    .maybeSingle();
  if (!alumno) return { ok: false, message: "No encontramos a este alumno." };
  if (alumno.estado !== "baja" && alumno.estado !== "descartado") {
    return { ok: false, message: esInteresado(alumno.estado) ? "Primero descartalo." : "Primero dalo de baja." };
  }
  const esperado = `${alumno.nombre} ${alumno.apellido}`.toLowerCase();
  if (nombreConfirmado.trim().replace(/\s+/g, " ").toLowerCase() !== esperado) {
    return { ok: false, message: "El nombre no coincide." };
  }

  const { error } = await supabase.from("alumnos").delete().eq("id", alumnoId);
  if (error) {
    console.error("[alumnos] No se pudo eliminar:", error.message);
    return { ok: false, message: ERROR_GENERAL };
  }
  // La copia del apto es un dato de salud: se borra con el alumno (todo lo de su carpeta).
  if (alumno.apto_medico_archivo) await borrarAptos(alumnoId);
  redirect(alumno.estado === "descartado" ? "/panel/alumnos/interesados" : "/panel/alumnos");
}

/** Suma o saca un profe en varios alumnos a la vez. Solo el admin. */
export async function asignarProfe(
  alumnoIds: string[],
  profeId: string,
  modo: "sumar" | "sacar",
): Promise<AlumnoActionResult> {
  const profe = await getCurrentProfe();
  if (!profe.esAdmin) return { ok: false, message: SOLO_ADMIN };
  const ids = [...new Set(alumnoIds)];
  if (ids.length === 0 || ![...ids, profeId].every((id) => idSchema.safeParse(id).success)) {
    return { ok: false, message: ERROR_GENERAL };
  }

  const supabase = await createClient();
  if (modo === "sumar") {
    // Solo se asignan profes que pueden entrar al panel.
    const { data: destino } = await supabase
      .from("profes")
      .select("activo, invitacion_pendiente")
      .eq("id", profeId)
      .maybeSingle();
    if (!destino?.activo || destino.invitacion_pendiente) {
      return { ok: false, message: "Solo se pueden asignar alumnos a profes activos que ya aceptaron la invitación." };
    }
    const { error } = await supabase
      .from("alumno_profes")
      .upsert(ids.map((alumno_id) => ({ alumno_id, profe_id: profeId })), { ignoreDuplicates: true });
    if (error) {
      console.error("[alumnos] No se pudo sumar el profe:", error.message);
      return { ok: false, message: ERROR_GENERAL };
    }
  } else {
    // Ningún alumno puede quedar sin profe.
    const { data: asignaciones, error: readError } = await supabase
      .from("alumno_profes")
      .select("alumno_id, profe_id")
      .in("alumno_id", ids);
    if (readError) {
      console.error("[alumnos] No se pudieron leer las asignaciones:", readError.message);
      return { ok: false, message: ERROR_GENERAL };
    }
    const quedarianSolos = ids.filter((id) => {
      const profes = (asignaciones ?? []).filter((a) => a.alumno_id === id).map((a) => a.profe_id);
      return profes.includes(profeId) && profes.length === 1;
    });
    if (quedarianSolos.length > 0) {
      return {
        ok: false,
        message:
          quedarianSolos.length === 1
            ? "Un alumno quedaría sin profe. Asignale otro antes de sacar este."
            : `${quedarianSolos.length} alumnos quedarían sin profe. Asignales otro antes de sacar este.`,
      };
    }
    const { error } = await supabase.from("alumno_profes").delete().eq("profe_id", profeId).in("alumno_id", ids);
    if (error) {
      console.error("[alumnos] No se pudo sacar el profe:", error.message);
      return { ok: false, message: ERROR_GENERAL };
    }
  }
  refresh();
  return { ok: true };
}

/**
 * Mueve a un interesado entre nuevo, en contacto y descartado. Lo puede hacer el admin
 * o un profe que lo tenga asignado (la base no deja tocar a los de otros).
 */
export async function setEstadoInteresado(alumnoId: string, estado: EstadoInteresado): Promise<AlumnoActionResult> {
  await getCurrentProfe();
  if (!idSchema.safeParse(alumnoId).success || !esInteresado(estado)) return { ok: false, message: ERROR_GENERAL };

  const supabase = await createClient();
  const { data: actual } = await supabase.from("alumnos").select("estado").eq("id", alumnoId).maybeSingle();
  if (!actual) return { ok: false, message: "No encontramos a este interesado." };
  if (!esInteresado(actual.estado)) return { ok: false, message: "Ya es alumno." };

  const { error } = await supabase.from("alumnos").update({ estado }).eq("id", alumnoId);
  if (error) {
    console.error("[alumnos] No se pudo cambiar el estado del interesado:", error.message);
    return { ok: false, message: error.hint === "solo_admin" ? SOLO_ADMIN : ERROR_GENERAL };
  }
  refresh();
  return { ok: true };
}

const pasarSchema = z.object({
  modalidad: z.enum(["distancia", "presencial"], "Elegí la modalidad."),
  empezo_el: fecha,
  profes: z.array(z.uuid()).min(1, "Asigná al menos un profe."),
});

export type PasarFieldErrors = Partial<Record<"modalidad" | "empezo_el" | "profes", string>>;
export type PasarResult = { ok: true } | { ok: false; message: string; fieldErrors?: PasarFieldErrors };

/** Pasa a un interesado a alumno activo, con su modalidad y sus profes. Solo el admin. */
export async function pasarAAlumno(
  alumnoId: string,
  datos: { modalidad: string; empezo_el: string; profes: string[] },
): Promise<PasarResult> {
  const profe = await getCurrentProfe();
  if (!profe.esAdmin) return { ok: false, message: SOLO_ADMIN };
  if (!idSchema.safeParse(alumnoId).success) return { ok: false, message: ERROR_GENERAL };

  const parsed = pasarSchema.safeParse(datos);
  if (!parsed.success) {
    const errors = z.flattenError(parsed.error).fieldErrors;
    return {
      ok: false,
      message: "Revisá los campos marcados.",
      fieldErrors: Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, (v as string[] | undefined)?.[0]])),
    };
  }

  const supabase = await createClient();
  const { data: actual } = await supabase.from("alumnos").select("estado").eq("id", alumnoId).maybeSingle();
  if (!actual) return { ok: false, message: "No encontramos a este interesado." };
  if (!esInteresado(actual.estado)) return { ok: false, message: "Ya es alumno." };

  // Primero los profes: si fallan, sigue como interesado y se puede volver a intentar.
  const profesError = await sincronizarProfes(supabase, alumnoId, parsed.data.profes);
  if (profesError) {
    console.error("[alumnos] No se pudieron asignar los profes al pasar a alumno:", profesError);
    return { ok: false, message: ERROR_GENERAL };
  }
  const { error } = await supabase
    .from("alumnos")
    .update({ estado: "activo", modalidad: parsed.data.modalidad, empezo_el: parsed.data.empezo_el })
    .eq("id", alumnoId);
  if (error) {
    console.error("[alumnos] No se pudo pasar a alumno:", error.message);
    return { ok: false, message: ERROR_GENERAL };
  }
  refresh();
  return { ok: true };
}

/** Borra los archivos del apto de un alumno. Si falla, queda en el log para borrarlo a mano. */
async function borrarAptos(alumnoId: string) {
  const admin = createAdminClient();
  if (!admin) return;
  const bucket = admin.storage.from(BUCKET_APTOS);
  const { data: archivos, error } = await bucket.list(alumnoId);
  const rutas = (archivos ?? []).map((a) => `${alumnoId}/${a.name}`);
  const { error: borrarError } = rutas.length ? await bucket.remove(rutas) : { error: null };
  if (error || borrarError) {
    console.error("[alumnos] No se pudo borrar el apto de", alumnoId, (error ?? borrarError)?.message);
  }
}
