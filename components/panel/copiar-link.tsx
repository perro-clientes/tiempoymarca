"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Botón que copia un link. Muestra "Copiado" un momento. */
export function CopiarLink({ url, label = "Copiar link" }: { url: string; label?: string }) {
  const [copiado, setCopiado] = useState(false);
  const [error, setError] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url);
      setError(false);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setError(true);
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button type="button" size="md" variant="outline" onClick={copiar}>
        {copiado ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        <span aria-live="polite">{copiado ? "Copiado" : label}</span>
      </Button>
      {error ? <span className="text-xs text-[#861A10]">No se pudo copiar. Copialo a mano: {url}</span> : null}
    </span>
  );
}
