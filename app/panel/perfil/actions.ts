"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { getCurrentProfe } from "@/lib/auth/profe";
import { AVATAR_BUCKET, isOwnAvatarPath } from "@/lib/avatars";
import { createClient } from "@/lib/supabase/server";

export type ProfileFormState =
  | { status: "idle" }
  | { status: "success" }
  | { status: "error"; message: string; fieldErrors?: { nombre?: string; apellido?: string } };

const nameField = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Completá tu ${label}.`)
    .max(60, `El ${label} puede tener hasta 60 caracteres.`);

const profileSchema = z.object({ nombre: nameField("nombre"), apellido: nameField("apellido") });

export async function updateProfile(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const profe = await getCurrentProfe();

  const parsed = profileSchema.safeParse({
    nombre: String(formData.get("nombre") ?? ""),
    apellido: String(formData.get("apellido") ?? ""),
  });
  if (!parsed.success) {
    const errors = z.flattenError(parsed.error).fieldErrors;
    return {
      status: "error",
      message: "Revisá los campos marcados.",
      fieldErrors: { nombre: errors.nombre?.[0], apellido: errors.apellido?.[0] },
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("profes").update(parsed.data).eq("id", profe.id);
  if (error) {
    console.error("[perfil] No se pudo guardar el perfil:", error.message);
    return { status: "error", message: "No pudimos guardar los cambios. Probá de nuevo en unos minutos." };
  }

  // Así el nombre se actualiza también en el menú de la barra.
  refresh();
  return { status: "success" };
}

export type AvatarResult = { ok: true } | { ok: false; message: string };

/**
 * Guarda la ruta de la foto recién subida (o null para sacarla) y borra las fotos anteriores del profe.
 * La subida la hace el navegador directo a Storage; acá solo se valida que la ruta sea de su carpeta.
 */
export async function setAvatar(path: string | null): Promise<AvatarResult> {
  const profe = await getCurrentProfe();
  if (path !== null && !isOwnAvatarPath(path, profe.id)) {
    return { ok: false, message: "No pudimos guardar la foto. Probá de nuevo." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("profes").update({ avatar_path: path }).eq("id", profe.id);
  if (error) {
    console.error("[perfil] No se pudo guardar la foto:", error.message);
    return { ok: false, message: "No pudimos guardar la foto. Probá de nuevo en unos minutos." };
  }

  // Limpieza: todo lo que quede en su carpeta y no sea la foto actual.
  const storage = supabase.storage.from(AVATAR_BUCKET);
  const { data: files } = await storage.list(profe.id);
  const stale = (files ?? []).map((file) => `${profe.id}/${file.name}`).filter((name) => name !== path);
  if (stale.length > 0) {
    const { error: removeError } = await storage.remove(stale);
    if (removeError) console.error("[perfil] No se pudieron borrar fotos viejas:", removeError.message);
  }

  refresh();
  return { ok: true };
}
