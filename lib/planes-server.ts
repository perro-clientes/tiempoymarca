import "server-only";
import { randomBytes } from "node:crypto";
import { absoluteUrl } from "@/lib/site-url";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/** Lo que necesita el popup para mandar el plan por WhatsApp. */
export type EnvioPlan = { alumno: string; whatsapp: string | null; plan: string; url: string };

const nuevoCodigo = () => randomBytes(18).toString("base64url");

/**
 * El link personal del alumno. Si todavía no tiene, se crea. Antes se comprueba con la sesión
 * del profe que lo puede ver; el código lo guarda el servidor (el panel no edita esa columna).
 */
export async function asegurarCodigo(alumnoId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data: alumno } = await supabase.from("alumnos").select("plan_codigo").eq("id", alumnoId).maybeSingle();
  if (!alumno) return null;
  if (alumno.plan_codigo) return alumno.plan_codigo;
  return guardarCodigoNuevo(alumnoId);
}

/** Guarda un código nuevo. Solo después de comprobar que el profe puede ver al alumno. */
export async function guardarCodigoNuevo(alumnoId: string): Promise<string | null> {
  const admin = createAdminClient();
  if (!admin) {
    console.error("[planes] Falta SUPABASE_SECRET_KEY: no se puede crear el link del alumno.");
    return null;
  }
  const codigo = nuevoCodigo();
  const { error } = await admin.from("alumnos").update({ plan_codigo: codigo }).eq("id", alumnoId);
  if (error) {
    console.error("[planes] No se pudo guardar el link del alumno:", error.message);
    return null;
  }
  return codigo;
}

/** Datos para el mensaje de WhatsApp de un plan. */
export async function datosEnvio(alumnoId: string, planNombre: string): Promise<EnvioPlan | null> {
  const codigo = await asegurarCodigo(alumnoId);
  if (!codigo) return null;
  const supabase = await createClient();
  const { data: alumno } = await supabase.from("alumnos").select("nombre, whatsapp").eq("id", alumnoId).maybeSingle();
  if (!alumno) return null;
  return { alumno: alumno.nombre, whatsapp: alumno.whatsapp, plan: planNombre, url: absoluteUrl(`/mi-plan/${codigo}`) };
}
