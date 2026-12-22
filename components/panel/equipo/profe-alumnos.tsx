"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Plus, Search, X } from "lucide-react";
import { asignarProfe } from "@/app/panel/alumnos/actions";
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
import { ESTADOS, MODALIDADES, type EstadoAlumno, type Modalidad } from "@/lib/alumnos";
import { cn } from "@/lib/utils";
import { FormSuccess, PanelCard } from "../panel-card";

export type AlumnoDelProfe = {
  id: string;
  nombre: string;
  apellido: string;
  modalidad: Modalidad;
  estado: EstadoAlumno;
  /** Cuántos profes tiene en total: si es 1, no se le puede sacar este. */
  profes: number;
};

type Props = {
  profeId: string;
  profeNombre: string;
  alumnos: AlumnoDelProfe[];
  /** Alumnos actuales que todavía no tiene (solo para el admin). */
  candidatos: AlumnoDelProfe[];
  /** El admin suma y saca alumnos. */
  puedeEditar: boolean;
  /** Solo a profes activos que ya aceptaron la invitación. */
  puedeSumar: boolean;
  esYo: boolean;
};

const chip = "inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold";
const chipModalidad = { distancia: "bg-pink text-bordo-dark", presencial: "bg-line text-aubergine" };
const normalizar = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Alumnos asignados a un profe. Es otra forma de asignar: lo mismo que "Sumar profe" en Alumnos. */
export function ProfeAlumnos({ profeId, profeNombre, alumnos, candidatos, puedeEditar, puedeSumar, esYo }: Props) {
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const actuales = alumnos.filter((a) => a.estado !== "baja");
  const deBaja = alumnos.length - actuales.length;

  const sacar = (a: AlumnoDelProfe) => {
    setAviso(null);
    startTransition(async () => {
      const result = await asignarProfe([a.id], profeId, "sacar");
      setAviso(
        result.ok
          ? { ok: true, texto: `Sacamos a ${a.nombre} ${a.apellido} de los alumnos de ${profeNombre}.` }
          : { ok: false, texto: result.message },
      );
    });
  };

  return (
    <PanelCard title={esYo ? "Tus alumnos" : "Sus alumnos"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground">
          {actuales.length} {actuales.length === 1 ? "alumno actual" : "alumnos actuales"}
          {deBaja > 0 ? ` y ${deBaja} de baja` : ""}
        </p>
        {puedeEditar && puedeSumar ? (
          <SumarAlumnos
            profeId={profeId}
            profeNombre={profeNombre}
            candidatos={candidatos}
            onListo={(texto) => setAviso({ ok: true, texto })}
          />
        ) : null}
      </div>
      {aviso ? aviso.ok ? <FormSuccess>{aviso.texto}</FormSuccess> : <FormError>{aviso.texto}</FormError> : null}

      {alumnos.length === 0 ? (
        <p className="rounded-xl bg-cream px-4 py-6 text-center text-muted-foreground">
          {esYo ? "Todavía no tenés alumnos asignados." : "Todavía no tiene alumnos asignados."}
        </p>
      ) : (
        <ul className="flex flex-col">
          {alumnos.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-line py-2.5 first:border-t-0 first:pt-0">
              <Link
                href={`/panel/alumnos/${a.id}`}
                className={cn("min-w-0 flex-1 truncate font-bold hover:text-bordo hover:underline", a.estado === "baja" && "text-muted-foreground")}
              >
                {a.nombre} {a.apellido}
              </Link>
              <span className={cn(chip, chipModalidad[a.modalidad])}>{MODALIDADES[a.modalidad].label}</span>
              {a.estado !== "activo" ? <span className={cn(chip, ESTADOS[a.estado].className)}>{ESTADOS[a.estado].label}</span> : null}
              {puedeEditar ? (
                <button
                  type="button"
                  onClick={() => sacar(a)}
                  disabled={pending || a.profes <= 1}
                  title={a.profes <= 1 ? "Es su único profe: asignale otro antes de sacarlo." : undefined}
                  aria-label={`Sacar a ${a.nombre} ${a.apellido} de sus alumnos`}
                  className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-pink hover:text-[#861A10] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-35"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {puedeEditar && alumnos.some((a) => a.profes <= 1) ? (
        <p className="text-xs text-muted-foreground">
          Si es el único profe de un alumno, no se lo puede sacar hasta que tenga otro.
        </p>
      ) : null}
    </PanelCard>
  );
}

type SumarProps = {
  profeId: string;
  profeNombre: string;
  candidatos: AlumnoDelProfe[];
  onListo: (aviso: string) => void;
};

function SumarAlumnos({ profeId, profeNombre, candidatos, onListo }: SumarProps) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [elegidos, setElegidos] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const visibles = useMemo(() => {
    const b = normalizar(q.trim());
    return b ? candidatos.filter((a) => normalizar(`${a.nombre} ${a.apellido}`).includes(b)) : candidatos;
  }, [candidatos, q]);

  const alternar = (id: string) =>
    setElegidos((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const sumar = () => {
    if (elegidos.size === 0) {
      setError("Elegí al menos un alumno.");
      return;
    }
    startTransition(async () => {
      const result = await asignarProfe([...elegidos], profeId, "sumar");
      if (!result.ok) {
        setError(result.message);
        return;
      }
      const n = elegidos.size;
      onListo(`Sumamos ${n} ${n === 1 ? "alumno" : "alumnos"} a ${profeNombre}.`);
      setOpen(false);
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        if (next) {
          setQ("");
          setElegidos(new Set());
          setError(null);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button size="md" variant="outline">
          <Plus aria-hidden="true" />
          Sumar alumnos
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[85svh] max-w-md flex-col rounded-2xl">
        <DialogHeader className="text-left">
          <DialogTitle className="font-display text-lg font-extrabold text-ink">Sumar alumnos a {profeNombre}</DialogTitle>
          <DialogDescription>Los alumnos siguen con los profes que ya tienen.</DialogDescription>
        </DialogHeader>
        {candidatos.length === 0 ? (
          <p className="text-muted-foreground">No hay otros alumnos para sumar.</p>
        ) : (
          <>
            <div className="relative">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar por nombre"
                aria-label="Buscar alumno por nombre"
                className="h-10 pl-9 text-sm"
              />
            </div>
            <fieldset className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
              <legend className="sr-only">Alumnos para sumar</legend>
              {visibles.length === 0 ? (
                <p className="py-4 text-center text-muted-foreground">Ningún alumno coincide.</p>
              ) : (
                visibles.map((a) => (
                  <label key={a.id} className="flex min-h-10 cursor-pointer items-center gap-2.5 border-t border-line first:border-t-0">
                    <input
                      type="checkbox"
                      checked={elegidos.has(a.id)}
                      onChange={() => alternar(a.id)}
                      className="size-4 accent-bordo"
                    />
                    <span className="min-w-0 flex-1 truncate">
                      {a.nombre} {a.apellido}
                    </span>
                    <span className="text-xs text-muted-foreground">{MODALIDADES[a.modalidad].label}</span>
                  </label>
                ))
              )}
            </fieldset>
          </>
        )}
        {error ? <FormError>{error}</FormError> : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" size="md" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            Cancelar
          </Button>
          <Button type="button" size="md" onClick={sumar} disabled={pending || candidatos.length === 0}>
            {pending ? "Sumando…" : elegidos.size > 0 ? `Sumar ${elegidos.size}` : "Sumar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
