import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AlumnoForm } from "@/components/panel/alumnos/alumno-form";
import { BackLink } from "@/components/panel/back-link";
import { PageHeader } from "@/components/panel/page-header";
import { esInteresado, nombreCompleto } from "@/lib/alumnos";
import { leerAlumno, profesAsignables } from "@/lib/alumnos-data";
import { getCurrentProfe } from "@/lib/auth/profe";

export const metadata: Metadata = { title: "Editar alumno" };

// El admin edita a cualquiera; el resto de los profes, solo a sus alumnos (la base no les muestra otros).
export default async function Page({ params }: PageProps<"/panel/alumnos/[id]/editar">) {
  const [{ id }, profe] = await Promise.all([params, getCurrentProfe()]);
  const [alumno, profes] = await Promise.all([leerAlumno(id), profe.esAdmin ? profesAsignables() : Promise.resolve([])]);
  if (!alumno) notFound();

  const ficha = `/panel/alumnos/${alumno.id}`;
  return (
    <>
      <div className="flex flex-col gap-2">
        <BackLink href={ficha}>{nombreCompleto(alumno)}</BackLink>
        <PageHeader title={esInteresado(alumno.estado) ? "Editar interesado" : "Editar alumno"} />
      </div>
      <AlumnoForm
        alumno={alumno}
        profeIds={alumno.profeIds}
        profes={profes}
        esAdmin={profe.esAdmin}
        volverA={ficha}
        interesado={esInteresado(alumno.estado)}
      />
    </>
  );
}
