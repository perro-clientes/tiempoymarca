import { redirect } from "next/navigation";
import { type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Cierra la sesión del lado del servidor. Lo usa el panel cuando un usuario no tiene acceso.
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const aviso = request.nextUrl.searchParams.get("aviso");
  redirect(aviso === "sin-acceso" ? "/auth/login?aviso=sin-acceso" : "/auth/login");
}
