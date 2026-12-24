"use client";

import { useActionState, useState, useTransition } from "react";
import { borrarGuia, guardarGuia, type GuiaFormState } from "@/app/panel/alumnos/guias/actions";
import { FormError } from "@/components/auth/auth-shell";
import { GuiaTexto } from "@/components/planes/guia-texto";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormSuccess, PanelCard } from "../panel-card";

type Props = { guia: { id: string; titulo: string; contenido: string; orden: number } | null };

/** Crear o editar una guía del equipo (solo el admin). Muestra cómo la va a ver el alumno. */
export function GuiaForm({ guia }: Props) {
  const [state, action, pending] = useActionState<GuiaFormState, FormData>(
    guardarGuia.bind(null, guia?.id ?? null),
    { status: "idle" },
  );
  const [contenido, setContenido] = useState(guia?.contenido ?? "");
  const e = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <PanelCard title={guia ? "Editar guía" : "Nueva guía"} titleId="guia-form">
        <form action={action} aria-labelledby="guia-form" className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-[1fr_7rem]">
            <div className="grid gap-1.5">
              <Label htmlFor="titulo">Título</Label>
              <Input id="titulo" name="titulo" required maxLength={80} defaultValue={guia?.titulo ?? ""} className="h-10 text-sm" aria-invalid={e?.titulo ? true : undefined} />
              {e?.titulo ? <p className="text-sm font-medium text-[#861A10]">{e.titulo}</p> : null}
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="orden">Orden</Label>
              <Input id="orden" name="orden" type="number" min={0} max={999} defaultValue={guia?.orden ?? 0} className="h-10 text-sm" />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="contenido">Texto</Label>
            <textarea
              id="contenido"
              name="contenido"
              rows={16}
              maxLength={20000}
              value={contenido}
              onChange={(ev) => setContenido(ev.target.value)}
              aria-describedby="contenido-ayuda"
              className="rounded-md border border-input bg-white px-3 py-2 font-mono text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <p id="contenido-ayuda" className="text-xs text-muted-foreground">
              &quot;## &quot; al principio de la línea para un subtítulo, &quot;- &quot; para una viñeta y **texto** para negrita. Dejá una línea en blanco entre párrafos.
            </p>
            {e?.contenido ? <p className="text-sm font-medium text-[#861A10]">{e.contenido}</p> : null}
          </div>
          {state.status === "error" && !e ? <FormError>{state.message}</FormError> : null}
          {state.status === "success" ? <FormSuccess>Guardamos la guía.</FormSuccess> : null}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" size="md" disabled={pending}>
              {pending ? "Guardando…" : guia ? "Guardar cambios" : "Crear guía"}
            </Button>
            {guia ? <BorrarGuia id={guia.id} /> : null}
          </div>
        </form>
      </PanelCard>
      <PanelCard title="Así la ve el alumno">
        {contenido.trim() ? <GuiaTexto contenido={contenido} /> : <p className="text-muted-foreground">Todavía no tiene texto.</p>}
      </PanelCard>
    </div>
  );
}

function BorrarGuia({ id }: { id: string }) {
  const [confirmar, setConfirmar] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="md"
        disabled={pending}
        onClick={() => {
          if (!confirmar) return setConfirmar(true);
          start(async () => {
            const r = await borrarGuia(id);
            if (r) setError(r.message);
          });
        }}
      >
        {pending ? "Borrando…" : confirmar ? "Tocá de nuevo para borrarla" : "Borrar guía"}
      </Button>
      {confirmar && !pending ? (
        <span className="text-xs text-muted-foreground">Las sesiones que la usan quedan sin guía.</span>
      ) : null}
      {error ? <FormError>{error}</FormError> : null}
    </>
  );
}
