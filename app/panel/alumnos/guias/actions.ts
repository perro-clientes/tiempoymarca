"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentProfe } from "@/lib/auth/profe";
import { createClient } from "@/lib/supabase/server";

export type GuiaFormState =
  | { status: "idle" }
  | { status: "success" }
  | { status: "error"; message: string; fieldErrors?: { titulo?: string; contenido?: string } };

const guiaSchema = z.object({
  titulo: z.string().trim().min(1, "Poné un título.").max(80, "Usá hasta 80 caracteres."),
  contenido: z.string().trim().max(20000, "La guía puede tener hasta 20.000 caracteres."),
  orden: z.coerce.number().int().min(0).max(999).catch(0),
});

const ERROR_GENERAL = "No pudimos guardar la guía. Probá de nuevo en unos minutos.";
const SOLO_ADMIN = "Solo el admin edita las guías.";

/** Crea (sin id) o edita una guía. Solo el admin. */
export async function guardarGuia(id: string | null, _prev: GuiaFormState, formData: FormData): Promise<GuiaFormState> {
  const profe = await getCurrentProfe();
  if (!profe.esAdmin) return { status: "error", message: SOLO_ADMIN };

  const parsed = guiaSchema.safeParse({
    titulo: String(formData.get("titulo") ?? ""),
    contenido: String(formData.get("contenido") ?? ""),
    orden: formData.get("orden"),
  });
  if (!parsed.success) {
    const e = z.flattenError(parsed.error).fieldErrors;
    return { status: "error", message: "Revisá los campos marcados.", fieldErrors: { titulo: e.titulo?.[0], contenido: e.contenido?.[0] } };
  }

  const supabase = await createClient();
  if (id) {
    if (!z.uuid().safeParse(id).success) return { status: "error", message: ERROR_GENERAL };
    const { error } = await supabase.from("guias").update(parsed.data).eq("id", id);
    if (error) {
      console.error("[guias] No se pudo guardar:", error.message);
      return { status: "error", message: ERROR_GENERAL };
    }
    refresh();
    return { status: "success" };
  }

  const { data, error } = await supabase.from("guias").insert(parsed.data).select("id").single();
  if (error || !data) {
    console.error("[guias] No se pudo crear:", error?.message);
    return { status: "error", message: ERROR_GENERAL };
  }
  redirect(`/panel/alumnos/guias/${data.id}`);
}

/** Borra una guía. Las sesiones que la usaban quedan sin guía. Solo el admin. */
export async function borrarGuia(id: string): Promise<{ ok: false; message: string } | undefined> {
  const profe = await getCurrentProfe();
  if (!profe.esAdmin) return { ok: false, message: SOLO_ADMIN };
  if (!z.uuid().safeParse(id).success) return { ok: false, message: ERROR_GENERAL };
  const supabase = await createClient();
  const { error } = await supabase.from("guias").delete().eq("id", id);
  if (error) {
    console.error("[guias] No se pudo borrar:", error.message);
    return { ok: false, message: "No pudimos borrar la guía. Probá de nuevo en unos minutos." };
  }
  redirect("/panel/alumnos/guias");
}
