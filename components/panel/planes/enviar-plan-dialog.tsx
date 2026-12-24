"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle } from "lucide-react";
import type { EnvioPlan } from "@/app/panel/alumnos/planes-actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { whatsappLink } from "@/lib/leads/whatsapp";
import { mensajePlan } from "@/lib/planes";

/**
 * Después de enviar un plan: el mensaje listo para mandarle al alumno por WhatsApp, con su link.
 * El profe lo puede cambiar antes de copiarlo o de abrir WhatsApp.
 */
export function EnviarPlanDialog({ envio, onClose }: { envio: EnvioPlan | null; onClose: () => void }) {
  return (
    <Dialog open={envio !== null} onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="max-w-md rounded-2xl bg-white">
        {envio ? <Contenido key={envio.url + envio.plan} envio={envio} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function Contenido({ envio }: { envio: EnvioPlan }) {
  const [mensaje, setMensaje] = useState(() => mensajePlan({ nombre: envio.alumno, plan: envio.plan, url: envio.url }));
  const [copiado, setCopiado] = useState(false);
  const [errorCopia, setErrorCopia] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(mensaje);
      setErrorCopia(false);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setErrorCopia(true);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1 pr-6">
        <DialogTitle className="font-display text-xl font-extrabold text-ink">Plan enviado a {envio.alumno}</DialogTitle>
        <DialogDescription className="text-sm text-muted-foreground">
          Ya lo ve en su link. Mandale este mensaje para avisarle; lo podés cambiar.
        </DialogDescription>
      </div>
      <label htmlFor="mensaje-plan" className="sr-only">
        Mensaje para el alumno
      </label>
      <textarea
        id="mensaje-plan"
        rows={5}
        value={mensaje}
        onChange={(e) => setMensaje(e.target.value)}
        className="rounded-xl border border-input bg-cream px-3 py-2.5 text-[15px] leading-relaxed text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="flex flex-wrap gap-2">
        {envio.whatsapp ? (
          <Button asChild size="md">
            <a href={`${whatsappLink(envio.whatsapp)}?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden="true" />
              Abrir WhatsApp
            </a>
          </Button>
        ) : null}
        <Button type="button" size="md" variant={envio.whatsapp ? "outline" : "default"} onClick={copiar}>
          {copiado ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          <span aria-live="polite">{copiado ? "Copiado" : "Copiar mensaje"}</span>
        </Button>
      </div>
      {envio.whatsapp ? null : (
        <p className="text-sm text-muted-foreground">No tiene un WhatsApp cargado en su ficha: copiá el mensaje y mandáselo.</p>
      )}
      {errorCopia ? <p className="text-sm text-[#861A10]">No se pudo copiar. Seleccioná el texto y copialo a mano.</p> : null}
    </div>
  );
}
