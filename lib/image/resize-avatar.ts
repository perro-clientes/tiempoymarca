/**
 * Recorta la imagen al cuadrado del centro y la achica a `size` px.
 * Devuelve WebP; si el navegador no sabe generar WebP (Safari viejo), JPEG.
 */
export async function resizeAvatar(file: File, size: number): Promise<{ blob: Blob; extension: "webp" | "jpg" }> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("No pudimos leer la imagen. Probá con una foto JPG o PNG.");
  });
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Tu navegador no pudo procesar la imagen.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close();

  const toBlob = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

  const webp = await toBlob("image/webp", 0.85);
  if (webp && webp.type === "image/webp") return { blob: webp, extension: "webp" };
  const jpeg = await toBlob("image/jpeg", 0.88);
  if (!jpeg) throw new Error("Tu navegador no pudo procesar la imagen.");
  return { blob: jpeg, extension: "jpg" };
}
