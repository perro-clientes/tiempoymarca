import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/panel/back-link";
import { PageHeader } from "@/components/panel/page-header";
import { PlanEditor } from "@/components/panel/planes/plan-editor";
import { esInteresado, nombreCompleto } from "@/lib/alumnos";
import { leerAlumno } from "@/lib/alumnos-data";
import { guiasParaElegir, planesCopiables, proximoLunes } from "@/lib/planes-data";

export const metadata: Metadata = { title: "Nuevo plan" };

export default async function Page({ params }: PageProps<"/panel/alumnos/[id]/plan/nuevo">) {
  const { id } = await params;
  const alumno = await leerAlumno(id);
  if (!alumno || esInteresado(alumno.estado)) notFound();
  const [guias, copiables] = await Promise.all([guiasParaElegir(), planesCopiables(id)]);

  return (
    <>
      <div className="flex flex-col gap-2">
        <BackLink href={`/panel/alumnos/${id}/plan`}>Plan de {alumno.nombre}</BackLink>
        <PageHeader title={`Nuevo plan para ${nombreCompleto(alumno)}`} />
      </div>
      <PlanEditor
        destino={{ tipo: "plan", alumnoId: id }}
        guias={guias}
        copiables={copiables}
        plan={{
          id: null,
          nombre: "",
          desde: proximoLunes(),
          dias_modo: "libres",
          estado: "borrador",
          semanas: [{ id: crypto.randomUUID(), nota: "", sesiones: [] }],
        }}
      />
    </>
  );
}
