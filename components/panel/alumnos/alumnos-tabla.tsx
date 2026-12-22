"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { asignarProfe } from "@/app/panel/alumnos/actions";
import { FormError } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ESTADOS, MODALIDADES, diasTexto, type EstadoAlumno, type Modalidad } from "@/lib/alumnos";
import type { ProfeOpcion } from "@/lib/alumnos-data";
import { cn } from "@/lib/utils";
import { FormSuccess } from "../panel-card";

export type AlumnoFila = {
  id: string;
  nombre: string;
  apellido: string;
  modalidad: Modalidad;
  estado: EstadoAlumno;
  objetivo: string | null;
  dias: number[];
  profeIds: string[];
  /** Nombres de los profes asignados. */
  profes: string[];
};

type Props = {
  alumnos: AlumnoFila[];
  esAdmin: boolean;
  /** Profes que el admin puede sumar o sacar. Vacío para el resto. */
  profes: ProfeOpcion[];
  vacio: string;
};

const chip = "inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold";
const chipModalidad = { distancia: "bg-pink text-bordo-dark", presencial: "bg-line text-aubergine" };

/** Lista de alumnos. El admin puede elegir varios y sumarles o sacarles un profe. */
export function AlumnosTabla({ alumnos, esAdmin, profes, vacio }: Props) {
  const [elegidos, setElegidos] = useState<Set<string>>(new Set());
  // Vive acá y no en la barra: la barra se cierra al terminar y el aviso tiene que quedar.
  const [aviso, setAviso] = useState<string | null>(null);
  const todosElegidos = alumnos.length > 0 && elegidos.size === alumnos.length;

  const alternar = (id: string, si: boolean) => {
    setAviso(null);
    setElegidos((prev) => {
      const next = new Set(prev);
      if (si) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  if (alumnos.length === 0) {
    return <p className="rounded-2xl border border-line bg-white px-4 py-8 text-center text-muted-foreground">{vacio}</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {esAdmin && elegidos.size > 0 ? (
        <BarraAsignar
          elegidos={[...elegidos]}
          profes={profes}
          onListo={(texto) => {
            setElegidos(new Set());
            setAviso(texto);
          }}
        />
      ) : aviso ? (
        <FormSuccess>{aviso}</FormSuccess>
      ) : null}
      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="sr-only sm:not-sr-only">
            <tr className="text-xs text-muted-foreground">
              {esAdmin ? (
                <th scope="col" className="w-10 py-3 pl-4">
                  <Checkbox
                    aria-label="Elegir todos"
                    checked={todosElegidos ? true : elegidos.size > 0 ? "indeterminate" : false}
                    onCheckedChange={(v) => {
                      setAviso(null);
                      setElegidos(v === true ? new Set(alumnos.map((a) => a.id)) : new Set());
                    }}
                    className="border-[#9C8590]"
                  />
                </th>
              ) : null}
              <th scope="col" className="px-4 py-3 font-medium sm:w-[34%]">
                Alumno
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Modalidad
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Profes
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Estado
              </th>
            </tr>
          </thead>
          <tbody>
            {alumnos.map((a) => {
              const nombre = `${a.nombre} ${a.apellido}`;
              const detalle = a.modalidad === "distancia" ? a.objetivo : a.dias.length ? diasTexto(a.dias) : null;
              const estado = ESTADOS[a.estado];
              return (
                <tr
                  key={a.id}
                  className={cn(
                    "relative grid gap-x-3 gap-y-1.5 border-t border-line px-4 py-3 first:border-t-0 hover:bg-cream sm:table-row sm:p-0 sm:first:border-t",
                    esAdmin ? "grid-cols-[auto_1fr]" : "grid-cols-1",
                  )}
                >
                  {esAdmin ? (
                    <td className="row-span-3 pt-0.5 sm:py-3 sm:pl-4">
                      <Checkbox
                        aria-label={`Elegir a ${nombre}`}
                        checked={elegidos.has(a.id)}
                        onCheckedChange={(v) => alternar(a.id, v === true)}
                        className="relative z-10 border-[#9C8590]"
                      />
                    </td>
                  ) : null}
                  <td className="min-w-0 sm:px-4 sm:py-3">
                    {/* El link cubre toda la fila (after:absolute), salvo el checkbox que queda encima. */}
                    <Link
                      href={`/panel/alumnos/${a.id}`}
                      className="block truncate font-bold text-ink after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-sm focus-visible:after:ring-2 focus-visible:after:ring-ring"
                    >
                      {nombre}
                    </Link>
                    {detalle ? <p className="truncate text-xs text-muted-foreground">{detalle}</p> : null}
                  </td>
                  <td className="flex flex-wrap gap-1.5 sm:table-cell sm:px-4 sm:py-3">
                    <span className={cn(chip, chipModalidad[a.modalidad])}>{MODALIDADES[a.modalidad].label}</span>
                    <span className={cn(chip, estado.className, "sm:hidden")}>{estado.label}</span>
                  </td>
                  <td className="text-xs text-muted-foreground sm:px-4 sm:py-3 sm:text-sm sm:text-ink">
                    <span className="sr-only sm:hidden">Profes: </span>
                    {a.profes.length ? a.profes.join(", ") : <span className="text-[#861A10]">Sin profe</span>}
                  </td>
                  <td className="hidden sm:table-cell sm:px-4 sm:py-3">
                    <span className={cn(chip, estado.className)}>{estado.label}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function BarraAsignar({ elegidos, profes, onListo }: { elegidos: string[]; profes: ProfeOpcion[]; onListo: (aviso: string) => void }) {
  const [profeId, setProfeId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const n = elegidos.length;

  const aplicar = (modo: "sumar" | "sacar") => {
    if (!profeId) {
      setError("Elegí un profe.");
      return;
    }
    const profe = profes.find((p) => p.id === profeId)?.nombre ?? "";
    startTransition(async () => {
      const result = await asignarProfe(elegidos, profeId, modo);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      const alumnos = `${n} ${n === 1 ? "alumno" : "alumnos"}`;
      onListo(modo === "sumar" ? `Sumamos a ${profe} en ${alumnos}.` : `Sacamos a ${profe} de ${alumnos}.`);
    });
  };

  return (
    <section
      aria-label="Asignar profe a los alumnos elegidos"
      className="flex flex-col gap-2 rounded-2xl border-2 border-bordo bg-white p-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-bold">
          {n} {n === 1 ? "elegido" : "elegidos"}
        </p>
        <label htmlFor="asignar-profe" className="sr-only">
          Profe
        </label>
        <select
          id="asignar-profe"
          value={profeId}
          onChange={(e) => {
            setProfeId(e.target.value);
            setError(null);
          }}
          className="h-10 min-w-[12rem] flex-1 rounded-lg border border-[#9C8590] bg-white px-3 text-sm sm:flex-none"
        >
          <option value="">Elegí un profe</option>
          {profes.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </select>
        <Button type="button" size="md" onClick={() => aplicar("sumar")} disabled={pending}>
          Sumar profe
        </Button>
        <Button type="button" size="md" variant="outline" onClick={() => aplicar("sacar")} disabled={pending}>
          Sacar profe
        </Button>
      </div>
      {error ? <FormError>{error}</FormError> : null}
    </section>
  );
}
