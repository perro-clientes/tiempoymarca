"use client";

import { useState, useTransition } from "react";
import { ExternalLink, RefreshCw } from "lucide-react";
import { cambiarLinkPlan } from "@/app/panel/alumnos/planes-actions";
import { FormError } from "@/components/auth/auth-shell";
import { CopiarLink } from "@/components/panel/copiar-link";
import { Button } from "@/components/ui/button";

/** El link personal del alumno: copiarlo, abrirlo o cambiarlo por uno nuevo. */
export function LinkDelAlumno({ alumnoId, url }: { alumnoId: string; url: string | null }) {
  const [confirmar, setConfirmar] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const cambiar = () =>
    start(async () => {
      const r = await cambiarLinkPlan(alumnoId);
      setConfirmar(false);
      setError(r.ok ? null : (r.message ?? null));
    });

  if (!url) {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="text-muted-foreground">Se crea solo al enviar el primer plan. También lo podés crear ahora.</p>
        <Button type="button" size="md" variant="outline" disabled={pending} onClick={cambiar}>
          {pending ? "Creando…" : "Crear link"}
        </Button>
        {error ? <FormError>{error}</FormError> : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="break-all rounded-lg bg-cream px-3 py-2 font-mono text-sm text-ink">{url}</p>
      <div className="flex flex-wrap items-start gap-2">
        <CopiarLink url={url} />
        <Button asChild size="md" variant="outline">
          <a href={url} target="_blank" rel="noopener noreferrer">
            <ExternalLink aria-hidden="true" />
            Ver como el alumno
          </a>
        </Button>
        <Button type="button" size="md" variant="ghost" disabled={pending} onClick={() => (confirmar ? cambiar() : setConfirmar(true))}>
          <RefreshCw aria-hidden="true" />
          {pending ? "Cambiando…" : confirmar ? "Confirmar: el link de ahora deja de andar" : "Cambiar link"}
        </Button>
      </div>
      {confirmar && !pending ? (
        <p className="text-sm text-muted-foreground">
          Usalo si el link llegó a otra persona. Después tenés que mandarle el nuevo al alumno.{" "}
          <button type="button" className="font-bold text-bordo underline" onClick={() => setConfirmar(false)}>
            No cambiar
          </button>
        </p>
      ) : null}
      {error ? <FormError>{error}</FormError> : null}
    </div>
  );
}
