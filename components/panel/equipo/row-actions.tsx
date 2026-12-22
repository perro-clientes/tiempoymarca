"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ChevronDown, Ellipsis, MailPlus, ShieldCheck, ShieldOff, Trash2, UserCheck, UserX, X } from "lucide-react";
import {
  cancelInvite,
  deleteProfe,
  resendInvite,
  setActivo,
  setAdmin,
  type TeamActionResult,
} from "@/app/panel/equipo/actions";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type Member = {
  id: string;
  name: string;
  email: string;
  esAdmin: boolean;
  estado: "activo" | "pendiente" | "baja";
};

type Accion = {
  key: string;
  label: string;
  icon: React.ComponentType<{ "aria-hidden"?: boolean }>;
  danger?: boolean;
  title: string;
  description: string;
  confirm: string;
  /** Después de hacerlo, el profe ya no existe: desde su ficha hay que volver a Equipo. */
  borra?: boolean;
  /** Si está, hay que escribir este texto (el email) para poder confirmar. */
  escribir?: string;
  run: (escrito: string) => Promise<TeamActionResult>;
};

function accionesPara(m: Member): Accion[] {
  if (m.estado === "pendiente") {
    return [
      {
        key: "reenviar",
        label: "Reenviar invitación",
        icon: MailPlus,
        title: "Reenviar invitación",
        description: `Le mandamos de nuevo el email a ${m.email}. El link anterior deja de servir.`,
        confirm: "Reenviar",
        run: () => resendInvite(m.id),
      },
      {
        key: "cancelar",
        label: "Cancelar invitación",
        icon: X,
        danger: true,
        title: "Cancelar invitación",
        description: `${m.name} no va a poder entrar con el link que le mandamos. Si cambiás de idea, lo podés invitar de nuevo.`,
        confirm: "Cancelar invitación",
        borra: true,
        run: () => cancelInvite(m.id),
      },
    ];
  }
  if (m.estado === "baja") {
    return [
      {
        key: "reactivar",
        label: "Reactivar",
        icon: UserCheck,
        title: `Reactivar a ${m.name}`,
        description: "Vuelve a poder entrar al panel con su email y contraseña de siempre.",
        confirm: "Reactivar",
        run: () => setActivo(m.id, true),
      },
      {
        key: "eliminar",
        label: "Eliminar",
        icon: Trash2,
        danger: true,
        title: `Eliminar a ${m.name}`,
        description: "Se borran su cuenta y su foto para siempre. No se puede deshacer.",
        confirm: "Eliminar para siempre",
        borra: true,
        escribir: m.email,
        run: (escrito) => deleteProfe(m.id, escrito),
      },
    ];
  }
  return [
    m.esAdmin
      ? {
          key: "quitar-admin",
          label: "Quitar admin",
          icon: ShieldOff,
          title: `Quitar admin a ${m.name}`,
          description: "Sigue en el equipo como profe, pero ya no puede sumar profes ni cambiar roles.",
          confirm: "Quitar admin",
          run: () => setAdmin(m.id, false),
        }
      : {
          key: "hacer-admin",
          label: "Hacer admin",
          icon: ShieldCheck,
          title: `Hacer admin a ${m.name}`,
          description: "Va a poder sumar profes, cambiar roles y dar de baja a otros profes.",
          confirm: "Hacer admin",
          run: () => setAdmin(m.id, true),
        },
    {
      key: "baja",
      label: "Dar de baja",
      icon: UserX,
      danger: true,
      title: `Dar de baja a ${m.name}`,
      description: "No va a poder entrar al panel. No se borra nada: lo podés reactivar cuando quieras.",
      confirm: "Dar de baja",
      run: () => setActivo(m.id, false),
    },
  ];
}

const itemClass = "min-h-9 cursor-pointer gap-2.5 rounded-lg px-2.5 text-sm [&_svg]:size-4";

/**
 * Acciones del admin sobre un profe. En la lista es el menú "⋯" de la fila; en la ficha, un botón
 * "Acciones". Cada acción pide confirmación antes de hacerse.
 */
export function RowActions({ member, enFicha = false }: { member: Member; enFicha?: boolean }) {
  const router = useRouter();
  const acciones = accionesPara(member);
  const [abierta, setAbierta] = useState<Accion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [escrito, setEscrito] = useState("");
  const [pending, startTransition] = useTransition();

  const confirmar = () => {
    if (!abierta) return;
    startTransition(async () => {
      const result = await abierta.run(escrito);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setAbierta(null);
      if (enFicha && abierta.borra) router.replace("/panel/equipo");
    });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {enFicha ? (
            <Button size="md" variant="outline">
              Acciones
              <ChevronDown aria-hidden="true" />
            </Button>
          ) : (
            <button
              type="button"
              aria-label={`Acciones para ${member.name}`}
              className="relative z-10 inline-flex size-9 items-center justify-center rounded-full border border-line bg-white text-ink transition-colors hover:bg-pink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:border-bordo data-[state=open]:bg-pink"
            >
              <Ellipsis aria-hidden="true" className="size-4" />
            </button>
          )}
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
              <Label htmlFor={`confirmar-${member.id}`}>
                Para confirmar, escribí <span className="font-bold">{abierta.escribir}</span>
              </Label>
              <Input
                id={`confirmar-${member.id}`}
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
              disabled={pending || (abierta?.escribir !== undefined && escrito.trim().toLowerCase() !== abierta.escribir.toLowerCase())}
            >
              {pending ? "Un momento…" : abierta?.confirm}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
