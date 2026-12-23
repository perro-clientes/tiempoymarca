"use client";

import { useState, useTransition } from "react";
import { UserCheck } from "lucide-react";
import { pasarAAlumno, setEstadoInteresado, type PasarFieldErrors } from "@/app/panel/alumnos/actions";
import { FormError } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MODALIDADES, type EstadoInteresado, type Modalidad } from "@/lib/alumnos";
import type { ProfeOpcion } from "@/lib/alumnos-data";
import { cn } from "@/lib/utils";

type Props = {
  interesado: { id: string; nombre: string; estado: EstadoInteresado; modalidad: Modalidad | null };
  esAdmin: boolean;
  /** Profes que el admin puede asignar, y los que ya tiene. */
  profes: ProfeOpcion[];
  profeIds: string[];
  /** Hoy en Argentina ("2026-12-23"), para "Empezó el". */
  hoy: string;
};

/** Botones de la ficha de un interesado. Cualquier profe suyo mueve el estado; pasar a alumno, solo el admin. */
export function InteresadoAcciones({ interesado, esAdmin, profes, profeIds, hoy }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const mover = (estado: EstadoInteresado) => {
    setError(null);
    startTransition(async () => {
      const result = await setEstadoInteresado(interesado.id, estado);
      if (!result.ok) setError(result.message);
    });
  };

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap justify-end gap-2">
        {interesado.estado === "nuevo" ? (
          <Button size="md" variant="outline" disabled={pending} onClick={() => mover("en_contacto")}>
            Marcar en contacto
          </Button>
        ) : null}
        {interesado.estado === "en_contacto" ? (
          <Button size="md" variant="outline" disabled={pending} onClick={() => mover("nuevo")}>
            Volver a nuevo
          </Button>
        ) : null}
        {interesado.estado === "descartado" ? (
          <Button size="md" variant="outline" disabled={pending} onClick={() => mover("nuevo")}>
            Recuperar
          </Button>
        ) : (
          <Button size="md" variant="outline" disabled={pending} onClick={() => mover("descartado")}>
            Descartar
          </Button>
        )}
        {esAdmin && interesado.estado !== "descartado" ? (
          <PasarAAlumno interesado={interesado} profes={profes} profeIds={profeIds} hoy={hoy} />
        ) : null}
      </div>
      {error ? <FormError>{error}</FormError> : null}
    </div>
  );
}

function PasarAAlumno({
  interesado,
  profes,
  profeIds,
  hoy,
}: Pick<Props, "interesado" | "profes" | "profeIds" | "hoy">) {
  const [open, setOpen] = useState(false);
  const [modalidad, setModalidad] = useState<Modalidad | null>(interesado.modalidad);
  const [elegidos, setElegidos] = useState<string[]>(profeIds);
  const [empezo, setEmpezo] = useState(hoy);
  const [errores, setErrores] = useState<PasarFieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const confirmar = () => {
    setError(null);
    setErrores({});
    startTransition(async () => {
      const result = await pasarAAlumno(interesado.id, { modalidad: modalidad ?? "", empezo_el: empezo, profes: elegidos });
      if (result.ok) {
        setOpen(false);
        return;
      }
      setError(result.message);
      setErrores(result.fieldErrors ?? {});
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        if (next) {
          setModalidad(interesado.modalidad);
          setElegidos(profeIds);
          setEmpezo(hoy);
          setErrores({});
          setError(null);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button size="md">
          <UserCheck aria-hidden="true" />
          Pasar a alumno
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[90svh] max-w-md flex-col gap-4 overflow-y-auto rounded-2xl">
        <DialogHeader className="text-left">
          <DialogTitle className="font-display text-lg font-extrabold text-ink">Pasar a {interesado.nombre} a alumno</DialogTitle>
          <DialogDescription>Queda como alumno activo, con los datos que ya cargó.</DialogDescription>
        </DialogHeader>

        <fieldset className="grid gap-2" aria-describedby={errores.modalidad ? "pasar-modalidad-error" : undefined}>
          <legend className="mb-1.5 text-sm font-medium">Modalidad</legend>
          {(Object.keys(MODALIDADES) as Modalidad[]).map((m) => (
            <label
              key={m}
              className={cn(
                "flex cursor-pointer items-center gap-2.5 rounded-xl border-2 bg-white px-3 py-2.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                modalidad === m ? "border-bordo bg-[#FBF0F5]" : "border-line hover:border-[#9C8590]",
              )}
            >
              <input type="radio" name="pasar-modalidad" checked={modalidad === m} onChange={() => setModalidad(m)} className="accent-bordo" />
              <span className="font-bold">{MODALIDADES[m].label}</span>
            </label>
          ))}
          {errores.modalidad ? (
            <p id="pasar-modalidad-error" className="text-sm font-medium text-[#861A10]">
              {errores.modalidad}
            </p>
          ) : null}
        </fieldset>

        <fieldset className="grid gap-1" aria-describedby={errores.profes ? "pasar-profes-error" : "pasar-profes-ayuda"}>
          <legend className="mb-1 text-sm font-medium">Profes</legend>
          <p id="pasar-profes-ayuda" className="mb-1 text-xs text-muted-foreground">
            Solo ven a este alumno los profes que marques (y los admin).
          </p>
          {profes.map((p) => (
            <label key={p.id} className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={elegidos.includes(p.id)}
                onChange={(e) =>
                  setElegidos((prev) => (e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)))
                }
                className="size-4 accent-bordo"
              />
              {p.nombre}
            </label>
          ))}
          {errores.profes ? (
            <p id="pasar-profes-error" className="text-sm font-medium text-[#861A10]">
              {errores.profes}
            </p>
          ) : null}
        </fieldset>

        <div className="grid gap-1.5">
          <Label htmlFor="pasar-empezo">
            Empezó el <span className="font-normal text-muted-foreground">(opcional)</span>
          </Label>
          <Input
            id="pasar-empezo"
            type="date"
            className="h-10 text-sm"
            value={empezo}
            onChange={(e) => setEmpezo(e.target.value)}
            aria-invalid={errores.empezo_el ? true : undefined}
          />
          {errores.empezo_el ? <p className="text-sm font-medium text-[#861A10]">{errores.empezo_el}</p> : null}
        </div>

        {error ? <FormError>{error}</FormError> : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" size="md" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            Cancelar
          </Button>
          <Button type="button" size="md" onClick={confirmar} disabled={pending}>
            {pending ? "Un momento…" : "Pasar a alumno"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
