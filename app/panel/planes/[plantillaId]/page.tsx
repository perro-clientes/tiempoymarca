import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/panel/back-link";
import { PageHeader } from "@/components/panel/page-header";
import { PlanEditor } from "@/components/panel/planes/plan-editor";
import { nombresDeProfes } from "@/lib/alumnos-data";
import { getCurrentProfe } from "@/lib/auth/profe";
import { leerSemanas, proximoLunes } from "@/lib/planes";
import { alumnosParaAsignar, guiasParaElegir } from "@/lib/planes-data";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Plantilla" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function Page({ params }: PageProps<"/panel/planes/[plantillaId]">) {
  const { plantillaId } = await params;
  if (!UUID.test(plantillaId)) notFound();
  const profe = await getCurrentProfe();
  const supabase = await createClient();
  const [{ data: plantilla }, guias, alumnos, nombres] = await Promise.all([
    supabase.from("plantillas").select("id, nombre, descripcion, dias_modo, semanas, creado_por").eq("id", plantillaId).maybeSingle(),
    guiasParaElegir(),
    alumnosParaAsignar(),
    nombresDeProfes(),
  ]);
  if (!plantilla) notFound();

  const esSuya = plantilla.creado_por === profe.id;
  const autor = esSuya ? "vos" : (plantilla.creado_por && nombres.get(plantilla.creado_por)) || null;

  return (
    <>
      <div className="flex flex-col gap-2">
        <BackLink href="/panel/planes">Plantillas</BackLink>
        <PageHeader title={plantilla.nombre} description={autor ? `Plantilla armada por ${autor}` : "Plantilla del equipo"} />
      </div>
      <PlanEditor
        destino={{ tipo: "plantilla", puedeEditar: esSuya || profe.esAdmin, autor, alumnos }}
        guias={guias}
        plan={{
          id: plantilla.id,
          nombre: plantilla.nombre,
          descripcion: plantilla.descripcion,
          desde: proximoLunes(),
          dias_modo: plantilla.dias_modo === "fijos" ? "fijos" : "libres",
          estado: "borrador",
          semanas: leerSemanas(plantilla.semanas),
        }}
      />
    </>
  );
}
