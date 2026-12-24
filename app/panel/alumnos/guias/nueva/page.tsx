import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/panel/back-link";
import { GuiaForm } from "@/components/panel/guias/guia-form";
import { PageHeader } from "@/components/panel/page-header";
import { getCurrentProfe } from "@/lib/auth/profe";

export const metadata: Metadata = { title: "Nueva guía" };

export default async function Page() {
  const profe = await getCurrentProfe();
  if (!profe.esAdmin) redirect("/panel/alumnos/guias");
  return (
    <>
      <BackLink href="/panel/alumnos/guias">Guías del equipo</BackLink>
      <PageHeader title="Nueva guía" />
      <GuiaForm guia={null} />
    </>
  );
}
