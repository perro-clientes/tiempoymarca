"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { avisarInteresadoNuevo } from "@/lib/email/interesado-emails";
import { isRateLimited } from "@/lib/leads/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { erroresDe, leerSumate, sumateSchema, TRAMPA, type SumateErrores } from "@/lib/sumate";
import { profeDelLink } from "@/lib/sumate-data";

export type SumateState =
  | { status: "idle" }
  | { status: "success" }
  | { status: "error"; message: string; errores?: SumateErrores };

const ERROR_GENERAL = "No pudimos enviar tus datos. Probá de nuevo en unos minutos.";

/**
 * Guarda a quien llena el formulario de /sumate como interesado ("nuevo").
 * Si vino por el link de un profe activo, queda asignado a ese profe.
 */
export async function enviarSumate(_prev: SumateState, formData: FormData): Promise<SumateState> {
  // Campo trampa: si un bot lo completó, respondemos como si nada para no darle pistas.
  const trampa = formData.get(TRAMPA);
  if (typeof trampa === "string" && trampa.trim() !== "") return { status: "success" };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "desconocida";
  if (isRateLimited(`sumate:${ip}`)) {
    return { status: "error", message: "Recibimos varios envíos seguidos desde tu conexión. Probá de nuevo en unos minutos." };
  }

  const parsed = sumateSchema.safeParse(leerSumate(formData));
  if (!parsed.success) {
    return { status: "error", message: "Revisá los campos marcados.", errores: erroresDe(parsed.error) };
  }
  const d = parsed.data;

  const admin = createAdminClient();
  if (!admin) {
    console.error("[sumate] Falta SUPABASE_SECRET_KEY: no se puede guardar el formulario.");
    return { status: "error", message: ERROR_GENERAL };
  }

  // El código del link se vuelve a buscar acá: no se confía en lo que mande el navegador.
  const codigo = String(formData.get("codigo") ?? "");
  const profe = codigo ? await profeDelLink(codigo) : null;

  const { data: alumno, error } = await admin
    .from("alumnos")
    .insert({
      nombre: d.nombre,
      apellido: d.apellido,
      fecha_nacimiento: d.fecha_nacimiento,
      whatsapp: d.whatsapp,
      email: d.email,
      experiencia: d.experiencia,
      mejores_marcas: d.mejores_marcas,
      registro: d.registro,
      registro_detalle: d.registro_detalle,
      modalidad: d.modalidad === "no_se" ? null : d.modalidad,
      objetivo: d.objetivo,
      fecha_objetivo: d.fecha_objetivo,
      veces_por_semana: d.veces_por_semana,
      lugar_tipo: d.lugar_tipo,
      lugar: d.lugar,
      lugar_medido: d.lugar_medido,
      apto_medico: d.apto_medico,
      lesiones: d.lesiones,
      mensaje: d.mensaje,
      estado: "nuevo",
      origen: "link",
      referido_por: profe?.id ?? null,
      acepto_privacidad_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error || !alumno) {
    console.error("[sumate] No se pudo guardar el interesado:", error?.message);
    return { status: "error", message: ERROR_GENERAL };
  }

  // Queda asignado al profe del link, si puede recibir alumnos. Si falla, lo asigna el admin.
  const asignadoA = profe?.puedeRecibir ? profe.id : null;
  if (asignadoA) {
    const { error: asignarError } = await admin
      .from("alumno_profes")
      .insert({ alumno_id: alumno.id, profe_id: asignadoA });
    if (asignarError) console.error("[sumate] No se pudo asignar el profe del link:", asignarError.message);
  }

  // El aviso sale después de responder: si falla, el interesado ya quedó guardado.
  after(() =>
    avisarInteresadoNuevo({
      id: alumno.id,
      nombre: d.nombre,
      apellido: d.apellido,
      whatsapp: d.whatsapp,
      modalidad: d.modalidad === "no_se" ? null : d.modalidad,
      objetivo: d.objetivo,
      veces_por_semana: d.veces_por_semana,
      vinoPor: profe?.nombre ?? null,
      profeId: asignadoA,
    }),
  );

  return { status: "success" };
}
