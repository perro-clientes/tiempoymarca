import { NextResponse, type NextRequest } from "next/server";
import { BUCKET_APTOS } from "@/lib/apto";
import { getCurrentProfe } from "@/lib/auth/profe";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Abre la copia del apto médico de un alumno.
 * El bucket es privado: primero se busca el alumno con la sesión del profe (si no lo puede
 * ver, no lo encuentra) y recién ahí se genera un link que vence en un minuto.
 */
export async function GET(_req: NextRequest, ctx: RouteContext<"/panel/alumnos/[id]/apto">) {
  await getCurrentProfe();
  const { id } = await ctx.params;
  if (!UUID.test(id)) return noEncontrado();

  const supabase = await createClient();
  const { data: alumno } = await supabase.from("alumnos").select("apto_medico_archivo").eq("id", id).maybeSingle();
  if (!alumno?.apto_medico_archivo) return noEncontrado();

  const admin = createAdminClient();
  const { data } = admin
    ? await admin.storage.from(BUCKET_APTOS).createSignedUrl(alumno.apto_medico_archivo, 60)
    : { data: null };
  if (!data?.signedUrl) {
    console.error("[apto] No se pudo generar el link del apto del alumno", id);
    return new NextResponse("No pudimos abrir el apto. Probá de nuevo en unos minutos.", { status: 500 });
  }

  const respuesta = NextResponse.redirect(data.signedUrl);
  respuesta.headers.set("Cache-Control", "private, no-store");
  respuesta.headers.set("Referrer-Policy", "no-referrer");
  return respuesta;
}

function noEncontrado() {
  return new NextResponse("No encontramos el apto de este alumno.", { status: 404 });
}
