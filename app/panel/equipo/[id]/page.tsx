import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProfeAlumnos, type AlumnoDelProfe } from "@/components/panel/equipo/profe-alumnos";
import { RowActions } from "@/components/panel/equipo/row-actions";
import { estadoChip } from "@/components/panel/equipo/team-list";
import { Avatar } from "@/components/panel/avatar";
import { BackLink } from "@/components/panel/back-link";
import { PanelCard } from "@/components/panel/panel-card";
import { getCurrentProfe } from "@/lib/auth/profe";
import { ESTADOS_ALUMNO, tieneModalidad } from "@/lib/alumnos";
import { avatarPublicUrl } from "@/lib/avatars";
import { absoluteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Ficha del profe" };

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const chip = "inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold";
const fecha = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "America/Argentina/Buenos_Aires",
});

// La ven todos los profes. Sus alumnos los ve el admin (y el propio profe en su ficha);
// sumar o sacar alumnos y el resto de las acciones son solo del admin.
export default async function Page({ params }: PageProps<"/panel/equipo/[id]">) {
  const [{ id }, yo] = await Promise.all([params, getCurrentProfe()]);
  if (!uuid.test(id)) notFound();

  const supabase = await createClient();
  const { data: p } = await supabase
    .from("profes")
    .select("id, email, nombre, apellido, es_admin, activo, invitacion_pendiente, invitado_at, avatar_path, created_at, link_codigo")
    .eq("id", id)
    .maybeSingle();
  if (!p) notFound();

  const esYo = p.id === yo.id;
  const nombre = [p.nombre, p.apellido].filter(Boolean).join(" ") || p.email || "";
  const estado = !p.activo ? "baja" : p.invitacion_pendiente ? "pendiente" : "activo";
  const verAlumnos = yo.esAdmin || esYo;

  let alumnos: AlumnoDelProfe[] = [];
  let candidatos: AlumnoDelProfe[] = [];
  if (verAlumnos) {
    // El admin recibe todos los alumnos; el profe, solo los suyos (lo resuelve la base).
    const { data, error } = await supabase
      .from("alumnos")
      .select("id, nombre, apellido, modalidad, estado, alumno_profes(profe_id)")
      .in("estado", [...ESTADOS_ALUMNO])
      .order("nombre")
      .order("apellido");
    if (error) console.error("[equipo] No se pudieron leer los alumnos:", error.message);
    const filas = (data ?? []).filter(tieneModalidad).map(({ alumno_profes, ...a }) => ({
      ...a,
      suyo: alumno_profes.some((ap) => ap.profe_id === p.id),
      profes: alumno_profes.length,
    }));
    alumnos = filas.filter((a) => a.suyo);
    candidatos = filas.filter((a) => !a.suyo && a.estado !== "baja");
  }

  // Referidos: quienes llegaron por su link. El admin los ve a todos; el profe, los suyos.
  let referidos: { llegaron: number; alumnos: number } | null = null;
  if (verAlumnos) {
    const { data, error } = await supabase.from("alumnos").select("estado").eq("referido_por", p.id);
    if (error) console.error("[equipo] No se pudieron leer los referidos:", error.message);
    const filas = data ?? [];
    referidos = {
      llegaron: filas.length,
      alumnos: filas.filter((r) => (ESTADOS_ALUMNO as readonly string[]).includes(r.estado)).length,
    };
  }

  return (
    <>
      <BackLink href="/panel/equipo">Equipo</BackLink>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar
            nombre={p.nombre}
            apellido={p.apellido}
            email={p.email ?? ""}
            avatarUrl={avatarPublicUrl(p.avatar_path)}
            size={72}
          />
          <div className="min-w-0">
            <h1 className="font-display text-[2rem] font-black leading-none tracking-[-0.01em] text-ink">
              {nombre}
              {esYo ? <span className="font-sans text-base font-normal text-muted-foreground"> (vos)</span> : null}
            </h1>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className={cn(chip, p.es_admin ? "bg-bordo text-white" : "bg-pink text-bordo-dark")}>
                {p.es_admin ? "Admin" : "Profe"}
              </span>
              <span className={cn(chip, estadoChip[estado].className)}>{estadoChip[estado].label}</span>
            </div>
          </div>
        </div>
        {yo.esAdmin && !esYo ? (
          <RowActions enFicha member={{ id: p.id, name: nombre, email: p.email ?? "", esAdmin: p.es_admin, estado }} />
        ) : esYo ? (
          <Link href="/panel/perfil" className="font-bold text-bordo hover:text-bordo-dark hover:underline">
            Editar mi perfil
          </Link>
        ) : null}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <PanelCard title="Datos">
          <dl className="flex flex-col">
            <Fila label="Email">
              {p.email ? (
                <a href={`mailto:${p.email}`} className="break-all hover:text-bordo hover:underline">
                  {p.email}
                </a>
              ) : null}
            </Fila>
            {estado === "pendiente" && p.invitado_at ? (
              <Fila label="Invitación enviada">{fecha.format(new Date(p.invitado_at))}</Fila>
            ) : (
              <Fila label="En el equipo desde">{fecha.format(new Date(p.created_at))}</Fila>
            )}
            {verAlumnos ? (
              <Fila label="Su link">{p.link_codigo ? absoluteUrl(`/sumate/${p.link_codigo}`).replace(/^https?:\/\//, "") : null}</Fila>
            ) : null}
          </dl>
          {referidos ? (
            <div className="grid grid-cols-2 gap-2 border-t border-line pt-3">
              <div className="flex flex-col">
                <span className="font-display text-2xl font-black leading-none text-ink">{referidos.llegaron}</span>
                <span className="text-xs text-muted-foreground">
                  {referidos.llegaron === 1 ? "llegó por su link" : "llegaron por su link"}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-display text-2xl font-black leading-none text-ink">{referidos.alumnos}</span>
                <span className="text-xs text-muted-foreground">{referidos.alumnos === 1 ? "es alumno" : "son alumnos"}</span>
              </div>
            </div>
          ) : null}
        </PanelCard>

        {verAlumnos ? (
          <ProfeAlumnos
            profeId={p.id}
            profeNombre={p.nombre || nombre}
            alumnos={alumnos}
            candidatos={candidatos}
            puedeEditar={yo.esAdmin}
            puedeSumar={yo.esAdmin && estado === "activo"}
            esYo={esYo}
          />
        ) : null}
      </div>
    </>
  );
}

function Fila({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 border-t border-line py-2 first:border-t-0 first:pt-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right">{children ?? <span className="text-muted-foreground">Sin cargar</span>}</dd>
    </div>
  );
}
