"use client";

import { useState, useTransition } from "react";
import { ChevronDown, Pause, Play, Trash2, UserX } from "lucide-react";
import { deleteAlumno, setEstadoAlumno, type AlumnoActionResult } from "@/app/panel/alumnos/actions";
import { FormError } from "@/components/auth/auth-shell";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { EstadoAlumno } from "@/lib/alumnos";
import { cn } from "@/lib/utils";

type Alumno = { id: string; nombre: string; estado: EstadoAlumno };

type Accion = {
  key: string;
  label: string;
  icon: React.ComponentType<{ "aria-hidden"?: boolean }>;
  danger?: boolean;
  title: string;
  description: string;
  confirm: string;
  escribir?: string;
  run: (escrito: string) => Promise<AlumnoActionResult>;
};

function accionesPara(a: Alumno): Accion[] {
  const reactivar: Accion = {
    key: "reactivar",
    label: "Reactivar",
    icon: Play,
    title: `Reactivar a ${a.nombre}`,
    description: "Vuelve a la lista de alumnos actuales.",
    confirm: "Reactivar",
    run: () => setEstadoAlumno(a.id, "activo"),
  };
  const baja: Accion = {
    key: "baja",
    label: "Dar de baja",
    icon: UserX,
    danger: true,
    title: `Dar de baja a ${a.nombre}`,
    description: "Pasa a la lista de alumnos de baja. No se borra nada: lo podés reactivar cuando quieras.",
    confirm: "Dar de baja",
    run: () => setEstadoAlumno(a.id, "baja"),
  };
  if (a.estado === "activo") {
    return [
      {
        key: "pausa",
        label: "Poner en pausa",
        icon: Pause,
        title: `Poner en pausa a ${a.nombre}`,
        description: "Sigue en la lista, marcado como en pausa. Sirve para vacaciones o una lesión.",
        confirm: "Poner en pausa",
        run: () => setEstadoAlumno(a.id, "pausado"),
      },
      baja,
    ];
  }
  const eliminar: Accion = {
    key: "eliminar",
    label: "Eliminar",
    icon: Trash2,
    danger: true,
    title: `Eliminar a ${a.nombre}`,
    description: "Se borran todos sus datos para siempre. No se puede deshacer.",
    confirm: "Eliminar para siempre",
    escribir: a.nombre,
    run: (escrito) => deleteAlumno(a.id, escrito),
  };
  if (a.estado === "pausado") return [reactivar, baja];
  // Un interesado descartado no se reactiva desde acá (se recupera como interesado): solo se elimina.
  if (a.estado === "descartado") return [eliminar];
  return [reactivar, eliminar];
}

const itemClass = "min-h-9 cursor-pointer gap-2.5 rounded-lg px-2.5 text-sm [&_svg]:size-4";
const normalizar = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();

/** Menú "Estado" de la ficha, solo para el admin. Cada cambio pide confirmación. */
export function AlumnoAcciones({ alumno }: { alumno: Alumno }) {
  const acciones = accionesPara(alumno);
  const [abierta, setAbierta] = useState<Accion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [escrito, setEscrito] = useState("");
  const [pending, startTransition] = useTransition();

  const confirmar = () => {
    if (!abierta) return;
    startTransition(async () => {
      const result = await abierta.run(escrito);
      if (result.ok) setAbierta(null);
      else setError(result.message);
    });
  };

  const falta = abierta?.escribir !== undefined && normalizar(escrito) !== normalizar(abierta.escribir);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="md" variant="outline">
            Estado
            <ChevronDown aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={6} className="w-52 rounded-xl p-1.5">
          {acciones.map((accion) => (
            <DropdownMenuItem
              key={accion.key}
              className={cn(itemClass, accion.danger && "text-[#861A10] focus:text-[#861A10]")}
              onSelect={() => {
                setError(null);
                setEscrito("");
                setAbierta(accion);
              }}
            >
              <accion.icon aria-hidden />
              {accion.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={abierta !== null} onOpenChange={(open) => !open && !pending && setAbierta(null)}>
        <AlertDialogContent className="max-w-md rounded-2xl text-left">
          <AlertDialogHeader className="text-left">
            <AlertDialogTitle className="font-display text-lg font-extrabold text-ink">{abierta?.title}</AlertDialogTitle>
            <AlertDialogDescription>{abierta?.description}</AlertDialogDescription>
          </AlertDialogHeader>
          {abierta?.escribir ? (
            <div className="grid gap-1.5">
              <Label htmlFor="confirmar-alumno">
                Para confirmar, escribí <span className="font-bold">{abierta.escribir}</span>
              </Label>
              <Input
                id="confirmar-alumno"
                className="h-10 text-sm"
                autoComplete="off"
                value={escrito}
                onChange={(event) => setEscrito(event.target.value)}
              />
            </div>
          ) : null}
          {error ? <FormError>{error}</FormError> : null}
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="mt-0 h-10 px-5 text-sm" disabled={pending}>
              Volver
            </AlertDialogCancel>
            <Button
              size="md"
              variant={abierta?.danger ? "destructive" : "default"}
              onClick={confirmar}
              disabled={pending || falta}
            >
              {pending ? "Un momento…" : abierta?.confirm}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
