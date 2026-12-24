"use client";

import { useState, useTransition } from "react";
import { MessageCircle } from "lucide-react";
import { envioDePlan, type EnvioPlan } from "@/app/panel/alumnos/planes-actions";
import { Button } from "@/components/ui/button";
import { EnviarPlanDialog } from "./enviar-plan-dialog";

/** Vuelve a abrir el mensaje de WhatsApp de un plan ya enviado. */
export function ReenviarPlan({ planId }: { planId: string }) {
  const [envio, setEnvio] = useState<EnvioPlan | null>(null);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await envioDePlan(planId);
            setError(!r);
            setEnvio(r);
          })
        }
      >
        <MessageCircle aria-hidden="true" />
        {pending ? "Armando…" : "Mensaje"}
      </Button>
      {error ? <span className="text-xs text-[#861A10]">No pudimos armar el mensaje.</span> : null}
      <EnviarPlanDialog envio={envio} onClose={() => setEnvio(null)} />
    </>
  );
}
