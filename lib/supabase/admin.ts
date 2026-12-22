import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/**
 * Cliente con la clave secreta del proyecto: saltea las reglas de acceso (RLS) y puede usar la API
 * de administración de Auth (invitar, borrar usuarios). Solo en el servidor y siempre después de
 * comprobar que quien lo pide es admin. Devuelve null si falta SUPABASE_SECRET_KEY.
 */
export function createAdminClient() {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) return null;
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
