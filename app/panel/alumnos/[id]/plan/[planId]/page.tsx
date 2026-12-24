import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/panel/back-link";
import { PageHeader } from "@/components/panel/page-header";
import { PlanEditor } from "@/components/panel/planes/plan-editor";
import { nombreCompleto } from "@/lib/alumnos";
import { leerAlumno } from "@/lib/alumnos-data";
import { leerSemanas } from "@/lib/planes";
import { guiasParaElegir } from "@/lib/planes-data";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Editar plan" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function Page({ params }: PageProps<"/panel/alumnos/[id]/plan/[planId]">) {
  const { id, planId } = await params;
  if (!UUID.test(planId)) notFound();
  const supabase = await createClient();
  const [alumno, { data: plan }, guias] = await Promise.all([
    leerAlumno(id),
    supabase.from("planes").select("id, nombre, desde, dias_modo, semanas, estado").eq("id", planId).eq("alumno_id", id).maybeSingle(),
    guiasParaElegir(),
  ]);
  if (!alumno || !plan) notFound();

  return (
    <>
      <div className="flex flex-col gap-2">
        <BackLink href={`/panel/alumnos/${id}/plan`}>Plan de {alumno.nombre}</BackLink>
        <PageHeader title={plan.nombre} description={nombreCompleto(alumno)} />
      </div>
      <PlanEditor
        destino={{ tipo: "plan", alumnoId: id }}
        guias={guias}
        plan={{
          id: plan.id,
          nombre: plan.nombre,
          desde: plan.desde,
          dias_modo: plan.dias_modo === "fijos" ? "fijos" : "libres",
          estado: plan.estado === "enviado" ? "enviado" : "borrador",
          semanas: leerSemanas(plan.semanas),
        }}
      />
    </>
  );
}
