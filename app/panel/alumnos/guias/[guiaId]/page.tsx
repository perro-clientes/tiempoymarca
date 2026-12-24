import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/panel/back-link";
import { GuiaForm } from "@/components/panel/guias/guia-form";
import { PageHeader } from "@/components/panel/page-header";
import { PanelCard } from "@/components/panel/panel-card";
import { GuiaTexto } from "@/components/planes/guia-texto";
import { getCurrentProfe } from "@/lib/auth/profe";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Guía" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function Page({ params }: PageProps<"/panel/alumnos/guias/[guiaId]">) {
  const { guiaId } = await params;
  if (!UUID.test(guiaId)) notFound();
  const profe = await getCurrentProfe();
  const supabase = await createClient();
  const { data: guia } = await supabase.from("guias").select("id, titulo, contenido, orden").eq("id", guiaId).maybeSingle();
  if (!guia) notFound();

  return (
    <>
      <BackLink href="/panel/alumnos/guias">Guías del equipo</BackLink>
      <PageHeader title={guia.titulo} />
      {profe.esAdmin ? (
        <GuiaForm guia={guia} />
      ) : (
        <PanelCard title="Así la ve el alumno" className="max-w-2xl">
          <GuiaTexto contenido={guia.contenido} />
        </PanelCard>
      )}
    </>
  );
}
