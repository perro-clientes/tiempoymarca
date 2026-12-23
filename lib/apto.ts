// Copia del apto médico: se sube desde /sumate y se ve desde la ficha del alumno.
// Es un dato de salud: el bucket es privado y solo se abre con links temporales.

export const BUCKET_APTOS = "aptos-medicos";

/**
 * Tope del archivo ya preparado. Las fotos se achican en el navegador antes de enviarse,
 * así que esto pesa sobre todo para los PDF. El envío del formulario admite hasta 4 MB
 * (next.config.ts), así que queda margen para el resto de los datos.
 */
export const MAX_APTO_BYTES = 3.5 * 1024 * 1024;
export const MAX_APTO_TEXTO = "3,5 MB";

/** Lo que acepta el selector de archivos. */
export const ACEPTA_APTO = "application/pdf,image/*";

type TipoApto = { ext: "pdf" | "jpg" | "png" | "webp"; contentType: string };

/**
 * Reconoce el tipo por los primeros bytes del archivo (no por el nombre ni por lo que
 * diga el navegador). Devuelve null si no es un PDF, JPG, PNG o WebP.
 */
export function tipoDeApto(bytes: Uint8Array): TipoApto | null {
  const empieza = (...firma: number[]) => firma.every((b, i) => bytes[i] === b);
  if (empieza(0x25, 0x50, 0x44, 0x46)) return { ext: "pdf", contentType: "application/pdf" }; // %PDF
  if (empieza(0xff, 0xd8, 0xff)) return { ext: "jpg", contentType: "image/jpeg" };
  if (empieza(0x89, 0x50, 0x4e, 0x47)) return { ext: "png", contentType: "image/png" };
  const webp = String.fromCharCode(...bytes.slice(8, 12));
  if (empieza(0x52, 0x49, 0x46, 0x46) && webp === "WEBP") return { ext: "webp", contentType: "image/webp" };
  return null;
}
