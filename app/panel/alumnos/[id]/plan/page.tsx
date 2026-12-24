import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { FichaPestanas } from "@/components/panel/alumnos/ficha-pestanas";
import { BackLink } from "@/components/panel/back-link";
import { PageHeader } from "@/components/panel/page-header";
import { PanelCard } from "@/components/panel/panel-card";
import { LinkDelAlumno } from "@/components/panel/planes/link-del-alumno";
import { ReenviarPlan } from "@/components/panel/planes/reenviar-plan";
import { Button } from "@/components/ui/button";
import { esInteresado, nombreCompleto } from "@/lib/alumnos";
import { leerAlumno } from "@/lib/alumnos-data";
import { finDelPlan, leerSemanas, planVigente, rangoSemana } from "@/lib/planes";
import { absoluteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Plan del alumno" };

const chip = "inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold";

export default async function Page({ params }: PageProps<"/panel/alumnos/[id]/plan">) {
  const { id } = await params;
  const alumno = await leerAlumno(id);
  if (!alumno || esInteresado(alumno.estado)) notFound();

  const supabase = await createClient();
  const { data: planes, error } = await supabase
    .from("planes")
    .select("id, nombre, desde, estado, semanas, updated_at")
    .eq("alumno_id", id)
    .order("desde", { ascending: false });

  const vigente = planVigente(planes ?? []);
  const url = alumno.plan_codigo ? absoluteUrl(`/mi-plan/${alumno.plan_codigo}`) : null;

  return (
    <>
      <div className="flex flex-col gap-2">
        <BackLink href="/panel/alumnos">Alumnos</BackLink>
        <PageHeader
          title={nombreCompleto(alumno)}
          actions={
            <Button asChild size="md">
              <Link href={`/panel/alumnos/${id}/plan/nuevo`}>
                <Plus aria-hidden="true" />
                Nuevo plan
              </Link>
            </Button>
          }
        />
      </div>
      <FichaPestanas id={id} activa="plan" />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <PanelCard title="Planes">
          {error ? (
            <p role="alert" className="text-[#861A10]">No pudimos cargar los planes. Probá de nuevo en unos minutos.</p>
          ) : !planes?.length ? (
            <p className="text-muted-foreground">Todavía no tiene planes. Armá el primero con “Nuevo plan”.</p>
          ) : (
            <ul className="-mx-2 flex flex-col">
              {planes.map((p) => {
                const semanas = leerSemanas(p.semanas);
                const fin = finDelPlan(p.desde, semanas.length);
                const esVigente = vigente?.id === p.id;
                return (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-2 py-2.5 hover:bg-cream">
                    <Link
                      href={`/panel/alumnos/${id}/plan/${p.id}`}
                      className="flex min-w-0 flex-1 flex-col rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="flex flex-wrap items-center gap-2 font-bold text-ink">
                        {p.nombre}
                        {esVigente ? (
                          <span className={cn(chip, "bg-[#E1F0E8] text-[#1B5238]")}>El que ve ahora</span>
                        ) : p.estado === "borrador" ? (
                          <span className={cn(chip, "bg-line text-aubergine")}>Borrador</span>
                        ) : null}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {rangoSemana(p.desde, 0).split(" al ")[0]} al {rangoSemana(fin, 0).split(" al ")[0]} ·{" "}
                        {semanas.length} {semanas.length === 1 ? "semana" : "semanas"}
                      </span>
                    </Link>
                    {p.estado === "enviado" ? <ReenviarPlan planId={p.id} /> : null}
                  </li>
                );
              })}
            </ul>
          )}
        </PanelCard>

        <PanelCard title="Link del alumno">
          <p className="-mt-2 text-sm text-muted-foreground">
            Es siempre el mismo: muestra el plan que le toca. Los borradores no se ven.
          </p>
          <LinkDelAlumno alumnoId={id} url={url} />
        </PanelCard>
      </div>
    </>
  );
}
