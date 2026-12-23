import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { avatarPublicUrl } from "@/lib/avatars";
import { createClient } from "@/lib/supabase/server";

export type Profe = {
  id: string;
  email: string;
  nombre: string | null;
  apellido: string | null;
  esAdmin: boolean;
  /** URL pública de la foto, o null si usa las iniciales. */
  avatarUrl: string | null;
  /** Código de su link para sumar alumnos (/sumate/<codigo>). Null hasta que tenga nombre. */
  linkCodigo: string | null;
};

/**
 * El profe que tiene la sesión abierta. Lee la cookie, así que se usa dentro de un <Suspense>.
 * Sin sesión manda al login; con sesión pero sin fila en profes (o inactivo) cierra la sesión.
 * React `cache` hace que se consulte una sola vez por pedido aunque la usen varios componentes.
 */
export const getCurrentProfe = cache(async (): Promise<Profe> => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/auth/login");

  const { data: profe } = await supabase
    .from("profes")
    .select("id, email, nombre, apellido, es_admin, activo, avatar_path, link_codigo")
    .eq("id", userId)
    .maybeSingle();

  if (!profe || !profe.activo) redirect("/auth/salir?aviso=sin-acceso");

  return {
    id: profe.id,
    email: profe.email ?? (claims.claims.email as string | undefined) ?? "",
    nombre: profe.nombre,
    apellido: profe.apellido,
    esAdmin: profe.es_admin,
    avatarUrl: avatarPublicUrl(profe.avatar_path),
    linkCodigo: profe.link_codigo,
  };
});

/** Para las pantallas que solo ve el admin. */
export async function requireAdmin(): Promise<Profe> {
  const profe = await getCurrentProfe();
  if (!profe.esAdmin) redirect("/panel");
  return profe;
}
