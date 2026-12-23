"use client";

import { useRef, useState } from "react";
import { FileText, Loader2, Upload, X } from "lucide-react";
import { ACEPTA_APTO, MAX_APTO_BYTES, MAX_APTO_TEXTO } from "@/lib/apto";

// Selector de la copia del apto médico para /sumate.
// Las fotos se achican acá antes de enviarse (una foto de celular pesa varios MB);
// los PDF van como están, con su tope.

const LADO_MAXIMO = 2000;

type Props = {
  archivo: File | null;
  onCambio: (archivo: File | null) => void;
  onError: (mensaje: string | null) => void;
  procesando: boolean;
  setProcesando: (v: boolean) => void;
  invalido: boolean;
};

export function ArchivoApto({ archivo, onCambio, onError, procesando, setProcesando, invalido }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [vista, setVista] = useState<string | null>(null);

  async function elegir(file: File | undefined) {
    onError(null);
    if (!file) return;
    setProcesando(true);
    try {
      const listo = await preparar(file);
      if (listo.size > MAX_APTO_BYTES) {
        onError(`El archivo pesa más de ${MAX_APTO_TEXTO}. Probá con una foto o un PDF más liviano.`);
        return;
      }
      onCambio(listo);
      setVista(listo.type.startsWith("image/") ? URL.createObjectURL(listo) : null);
    } catch {
      onError("No pudimos leer el archivo. Probá con una foto JPG o un PDF.");
    } finally {
      setProcesando(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function quitar() {
    onCambio(null);
    onError(null);
    if (vista) URL.revokeObjectURL(vista);
    setVista(null);
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Sin name: el archivo ya preparado se agrega al enviar el formulario. */}
      <input
        ref={inputRef}
        id="apto_archivo"
        type="file"
        accept={ACEPTA_APTO}
        className="peer sr-only"
        aria-invalid={invalido || undefined}
        aria-describedby={invalido ? "apto_archivo-error" : undefined}
        onChange={(e) => elegir(e.currentTarget.files?.[0])}
      />

      {archivo ? (
        <div className="flex max-w-sm items-center gap-3 rounded-xl border-[1.5px] border-bordo bg-pink px-3 py-2.5">
          {vista ? (
            // eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:), no pasa por next/image
            <img src={vista} alt="" className="size-12 shrink-0 rounded-md object-cover" />
          ) : (
            <FileText aria-hidden className="size-8 shrink-0 text-bordo" />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{archivo.name}</p>
            <p className="text-xs text-muted-foreground">{tamano(archivo.size)}</p>
          </div>
          <button
            type="button"
            onClick={quitar}
            aria-label="Quitar el archivo"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-bordo hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      ) : (
        <label
          htmlFor="apto_archivo"
          className="flex max-w-sm cursor-pointer items-center gap-3 rounded-xl border-[1.5px] border-dashed border-bordo/40 bg-white px-4 py-4 text-lg transition-colors hover:border-bordo/70 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-aria-[invalid=true]:border-[#861A10]"
        >
          {procesando ? (
            <Loader2 aria-hidden className="size-5 animate-spin text-bordo" />
          ) : (
            <Upload aria-hidden className="size-5 text-bordo" />
          )}
          <span>{procesando ? "Preparando…" : "Elegir foto o PDF"}</span>
        </label>
      )}
    </div>
  );
}

/** Las fotos se pasan a JPG de hasta 2000 px de lado; los PDF quedan igual. */
async function preparar(file: File): Promise<File> {
  if (file.type === "application/pdf") return file;
  if (!file.type.startsWith("image/")) throw new Error("tipo");

  const imagen = await createImageBitmap(file);
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(imagen.width * escala);
  canvas.height = Math.round(imagen.height * escala);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#fff"; // los PNG con transparencia quedan sobre blanco
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(imagen, 0, 0, canvas.width, canvas.height);
  imagen.close();

  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.82));
  if (!blob) throw new Error("blob");
  return new File([blob], "apto-medico.jpg", { type: "image/jpeg" });
}

function tamano(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}
