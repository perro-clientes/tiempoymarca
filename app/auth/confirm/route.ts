import { type EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth/errors";
import { createClient } from "@/lib/supabase/server";

// Destino de los links que manda Supabase por email (recuperar contraseña, invitaciones).
// Acepta los dos formatos: ?token_hash=...&type=... (plantilla de email personalizada)
// o ?code=... (link estándar de Supabase, que se abre en el mismo navegador donde se pidió).
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  const supabase = await createClient();

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) redirect(next);
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) redirect(next);
  }

  redirect("/auth/error");
}
