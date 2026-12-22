"use client";

import { useRef, useState, useTransition } from "react";
import { setAvatar } from "@/app/panel/perfil/actions";
import { FormError } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { AVATAR_BUCKET, AVATAR_SIZE } from "@/lib/avatars";
import { resizeAvatar } from "@/lib/image/resize-avatar";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "../avatar";

const MAX_INPUT_BYTES = 15 * 1024 * 1024;

type AvatarFormProps = {
  profeId: string;
  nombre: string | null;
  apellido: string | null;
  email: string;
  avatarUrl: string | null;
};

/** Subir o sacar la foto de perfil. La achica en el navegador y la sube directo a Storage. */
export function AvatarForm({ profeId, nombre, apellido, email, avatarUrl }: AvatarFormProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isRemoving, startRemoving] = useTransition();
  const busy = isUploading || isRemoving;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Elegí una imagen (JPG, PNG o WebP).");
      return;
    }
    if (file.size > MAX_INPUT_BYTES) {
      setError("La imagen es muy pesada. Elegí una de menos de 15 MB.");
      return;
    }
    setIsUploading(true);
    try {
      const { blob, extension } = await resizeAvatar(file, AVATAR_SIZE);
      const path = `${profeId}/avatar-${Date.now()}.${extension}`;
      const { error: uploadError } = await createClient()
        .storage.from(AVATAR_BUCKET)
        .upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false });
      if (uploadError) throw new Error("No pudimos subir la foto. Probá de nuevo en unos minutos.");
      const result = await setAvatar(path);
      if (!result.ok) throw new Error(result.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos subir la foto. Probá de nuevo.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemove = () => {
    setError(null);
    startRemoving(async () => {
      const result = await setAvatar(null);
      if (!result.ok) setError(result.message);
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-4">
        <Avatar nombre={nombre} apellido={apellido} email={email} avatarUrl={avatarUrl} size={72} />
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            id="avatar-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={handleFile}
          />
          <Button type="button" size="sm" disabled={busy} onClick={() => inputRef.current?.click()}>
            {isUploading ? "Subiendo…" : avatarUrl ? "Cambiar foto" : "Subir foto"}
          </Button>
          {avatarUrl ? (
            <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={handleRemove}>
              {isRemoving ? "Sacando…" : "Sacar foto"}
            </Button>
          ) : null}
        </div>
      </div>
      {error ? <FormError>{error}</FormError> : null}
    </div>
  );
}
