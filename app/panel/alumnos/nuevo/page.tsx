import type { Metadata } from "next";
import { AlumnoForm } from "@/components/panel/alumnos/alumno-form";
import { BackLink } from "@/components/panel/back-link";
import { PageHeader } from "@/components/panel/page-header";
import { profesAsignables } from "@/lib/alumnos-data";
import { requireAdmin } from "@/lib/auth/profe";

export const metadata: Metadata = { title: "Alumno nuevo" };

// Solo el admin da de alta alumnos.
export default async function Page() {
  await requireAdmin();
  const profes = await profesAsignables();
  return (
    <>
      <div className="flex flex-col gap-2">
        <BackLink href="/panel/alumnos">Alumnos</BackLink>
        <PageHeader title="Alumno nuevo" />
      </div>
      <AlumnoForm profes={profes} esAdmin volverA="/panel/alumnos" />
    </>
  );
}
