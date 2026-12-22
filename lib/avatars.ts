export const AVATAR_BUCKET = "avatares";
/** Lado de la foto que se sube, en px. Se muestra a 32-80 px, así que alcanza y sobra en pantallas retina. */
export const AVATAR_SIZE = 256;

/** URL pública de una foto del bucket. Es el formato fijo de Supabase Storage para buckets públicos. */
export function avatarPublicUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${base}/storage/v1/object/public/${AVATAR_BUCKET}/${encoded}`;
}

/** Una ruta válida es <id del profe>/<archivo>, sin subcarpetas ni "..". */
export function isOwnAvatarPath(path: string, profeId: string) {
  return /^[0-9a-f-]{36}\/avatar-\d+\.(webp|jpg|png)$/.test(path) && path.startsWith(`${profeId}/`);
}
