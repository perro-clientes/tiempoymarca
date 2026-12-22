import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { TeamList, type TeamMember } from "@/components/panel/equipo/team-list";
import { PageHeader } from "@/components/panel/page-header";
import { Button } from "@/components/ui/button";
import { getCurrentProfe } from "@/lib/auth/profe";
import { avatarPublicUrl } from "@/lib/avatars";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Equipo" };

const estadoOrden = { activo: 0, pendiente: 1, baja: 2 } as const;

// Todos los profes ven el equipo. Sumar profes y los menús de cada fila son solo del admin.
export default async function Page() {
  const profe = await getCurrentProfe();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profes")
    .select("id, email, nombre, apellido, es_admin, activo, invitacion_pendiente, invitado_at, avatar_path");
  if (error) console.error("[equipo] No se pudo leer el equipo:", error.message);

  const members: TeamMember[] = (data ?? [])
    .map((row) => ({
      id: row.id,
      email: row.email ?? "",
      nombre: row.nombre,
      apellido: row.apellido,
      esAdmin: row.es_admin,
      estado: !row.activo ? "baja" : row.invitacion_pendiente ? "pendiente" : "activo",
      invitadoAt: row.invitado_at,
      avatarUrl: avatarPublicUrl(row.avatar_path),
    }) satisfies TeamMember)
    .sort(
      (a, b) =>
        Number(b.id === profe.id) - Number(a.id === profe.id) ||
        estadoOrden[a.estado] - estadoOrden[b.estado] ||
        Number(b.esAdmin) - Number(a.esAdmin) ||
        fullName(a).localeCompare(fullName(b), "es"),
    );

  const activos = members.filter((m) => m.estado === "activo").length;
  const pendientes = members.filter((m) => m.estado === "pendiente").length;

  return (
    <>
      <PageHeader
        title="Equipo"
        description={error ? undefined : resumen(activos, pendientes)}
        actions={
          profe.esAdmin ? (
            <Button asChild size="md">
              <Link href="/panel/equipo/nuevo">
                <Plus aria-hidden="true" />
                Sumar profe
              </Link>
            </Button>
          ) : undefined
        }
      />
      {error ? (
        <p role="alert" className="rounded-lg bg-[#FADBD6] px-3 py-2.5 text-sm font-medium text-[#861A10]">
          No pudimos cargar el equipo. Probá de nuevo en unos minutos.
        </p>
      ) : (
        <TeamList members={members} currentId={profe.id} canManage={profe.esAdmin} />
      )}
    </>
  );
}

function fullName(m: TeamMember) {
  return [m.nombre, m.apellido].filter(Boolean).join(" ") || m.email;
}

function resumen(activos: number, pendientes: number) {
  const a = `${activos} ${activos === 1 ? "profe activo" : "profes activos"}`;
  if (pendientes === 0) return a;
  return `${a} y ${pendientes} ${pendientes === 1 ? "invitación pendiente" : "invitaciones pendientes"}`;
}
