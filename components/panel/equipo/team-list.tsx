import Link from "next/link";
import { cn } from "@/lib/utils";
import { Avatar } from "../avatar";
import { RowActions } from "./row-actions";

export type TeamMember = {
  id: string;
  email: string;
  nombre: string | null;
  apellido: string | null;
  esAdmin: boolean;
  estado: "activo" | "pendiente" | "baja";
  invitadoAt: string | null;
  avatarUrl: string | null;
};

type TeamListProps = {
  members: TeamMember[];
  currentId: string;
  /** El admin ve el menú de cada fila. */
  canManage: boolean;
};

const chip = "inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold";

export const estadoChip = {
  activo: { label: "Activo", className: "bg-[#E1F0E8] text-[#1B5238]" },
  pendiente: { label: "Invitación pendiente", className: "bg-[#FBEACB] text-[#6E4300]" },
  baja: { label: "Dado de baja", className: "bg-[#F1E8EB] text-muted-foreground" },
} as const;

const fecha = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "short",
  timeZone: "America/Argentina/Buenos_Aires",
});

/** Lista del equipo: en pantallas chicas cada profe es una tarjeta; desde sm, una tabla. */
export function TeamList({ members, currentId, canManage }: TeamListProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white">
      <table className="w-full text-left text-sm">
        <thead className="sr-only sm:not-sr-only">
          <tr className="text-xs text-muted-foreground">
            <th scope="col" className="px-4 py-3 font-medium sm:w-[46%]">
              Profe
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Rol
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Estado
            </th>
            <th scope="col" className="w-14 px-4 py-3">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {members.map((m) => {
            const isMe = m.id === currentId;
            const name = [m.nombre, m.apellido].filter(Boolean).join(" ");
            const estado = estadoChip[m.estado];
            return (
              <tr
                key={m.id}
                className="relative grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 border-t border-line px-4 py-3 first:border-t-0 sm:table-row sm:p-0 sm:first:border-t hover:bg-cream"
              >
                <td className="min-w-0 sm:px-4 sm:py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar nombre={m.nombre} apellido={m.apellido} email={m.email} avatarUrl={m.avatarUrl} size={36} />
                    <div className={cn("min-w-0", m.estado === "baja" && "opacity-60")}>
                      {/* El link cubre toda la fila (after:absolute), salvo el menú "⋯" que queda encima. */}
                      <Link
                        href={`/panel/equipo/${m.id}`}
                        className="block truncate font-bold text-ink after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-sm focus-visible:after:ring-2 focus-visible:after:ring-ring"
                      >
                        {name || m.email}
                        {isMe ? <span className="font-normal text-muted-foreground"> (vos)</span> : null}
                      </Link>
                      {name ? <p className="truncate text-xs text-muted-foreground">{m.email}</p> : null}
                    </div>
                  </div>
                </td>
                <td className="col-start-1 row-start-2 inline-flex flex-wrap items-center gap-1.5 sm:table-cell sm:px-4 sm:py-3">
                  <span className="sr-only sm:hidden">Rol: </span>
                  <span className={cn(chip, m.esAdmin ? "bg-bordo text-white" : "bg-pink text-bordo-dark")}>
                    {m.esAdmin ? "Admin" : "Profe"}
                  </span>
                  <span className={cn(chip, estado.className, "sm:hidden")}>{estado.label}</span>
                </td>
                <td className="hidden sm:table-cell sm:px-4 sm:py-3">
                  <span className={cn(chip, estado.className)}>{estado.label}</span>
                  {m.estado === "pendiente" && m.invitadoAt ? (
                    <p className="mt-1 text-xs text-muted-foreground">Enviada el {fecha.format(new Date(m.invitadoAt))}</p>
                  ) : null}
                </td>
                <td className="col-start-2 row-span-2 row-start-1 self-center sm:table-cell sm:px-4 sm:py-3 sm:text-right">
                  {canManage && !isMe ? <RowActions member={{ id: m.id, name: name || m.email, email: m.email, esAdmin: m.esAdmin, estado: m.estado }} /> : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
