import "server-only";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";

export type ProfeDelLink = {
  id: string;
  nombre: string;
  /** Activo y con la invitación aceptada: se le asigna el interesado. */
  puedeRecibir: boolean;
};

const CODIGO = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * El profe dueño de un link /sumate/<codigo>, o null si el código no existe.
 * Lo lee el servidor con la clave secreta: quien visita el link no tiene sesión.
 */
export const profeDelLink = cache(async (codigo: string): Promise<ProfeDelLink | null> => {
  const limpio = codigo.trim().toLowerCase();
  if (!CODIGO.test(limpio) || limpio.length > 30) return null;
  const admin = createAdminClient();
  if (!admin) {
    console.error("[sumate] Falta SUPABASE_SECRET_KEY: el link no puede buscar al profe.");
    return null;
  }
  const { data, error } = await admin
    .from("profes")
    .select("id, nombre, apellido, email, activo, invitacion_pendiente")
    .eq("link_codigo", limpio)
    .maybeSingle();
  if (error) console.error("[sumate] No se pudo leer el profe del link:", error.message);
  if (!data) return null;
  return {
    id: data.id,
    nombre: data.nombre?.trim() || data.email?.split("@")[0] || "",
    puedeRecibir: data.activo && !data.invitacion_pendiente,
  };
});
