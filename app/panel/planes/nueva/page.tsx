import type { Metadata } from "next";
import { BackLink } from "@/components/panel/back-link";
import { PageHeader } from "@/components/panel/page-header";
import { PlanEditor } from "@/components/panel/planes/plan-editor";
import { getCurrentProfe } from "@/lib/auth/profe";
import { alumnosParaAsignar, guiasParaElegir, planesCopiables, proximoLunes } from "@/lib/planes-data";

export const metadata: Metadata = { title: "Nueva plantilla" };

export default async function Page() {
  await getCurrentProfe();
  const [guias, copiables, alumnos] = await Promise.all([guiasParaElegir(), planesCopiables(null), alumnosParaAsignar()]);
  return (
    <>
      <div className="flex flex-col gap-2">
        <BackLink href="/panel/planes">Plantillas</BackLink>
        <PageHeader title="Nueva plantilla" />
      </div>
      <PlanEditor
        destino={{ tipo: "plantilla", puedeEditar: true, autor: null, alumnos }}
        guias={guias}
        copiables={copiables}
        plan={{
          id: null,
          nombre: "",
          descripcion: "",
          desde: proximoLunes(),
          dias_modo: "libres",
          estado: "borrador",
          semanas: [{ id: crypto.randomUUID(), nota: "", sesiones: [] }],
        }}
      />
    </>
  );
}
