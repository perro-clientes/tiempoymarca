import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { AlumnoAcciones } from "@/components/panel/alumnos/alumno-acciones";
import { BackLink } from "@/components/panel/back-link";
import { PageHeader } from "@/components/panel/page-header";
import { PanelCard } from "@/components/panel/panel-card";
import { Button } from "@/components/ui/button";
import { ESTADOS, MODALIDADES, diasTexto, edad, fechaCorta, nombreCompleto } from "@/lib/alumnos";
import { leerAlumno, nombresDeProfes } from "@/lib/alumnos-data";
import { getCurrentProfe } from "@/lib/auth/profe";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Ficha del alumno" };

const chip = "inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold";

export default async function Page({ params }: PageProps<"/panel/alumnos/[id]">) {
  const [{ id }, profe] = await Promise.all([params, getCurrentProfe()]);
  const [alumno, nombres] = await Promise.all([leerAlumno(id), nombresDeProfes()]);
  if (!alumno) notFound();

  const nombre = nombreCompleto(alumno);
  const profes = alumno.profeIds
    .map((pid) => ({ id: pid, nombre: nombres.get(pid) ?? "" }))
    .filter((p) => p.nombre)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  const estado = ESTADOS[alumno.estado];
  const años = edad(alumno.fecha_nacimiento);

  return (
    <>
      <div className="flex flex-col gap-2">
        <BackLink href="/panel/alumnos">Alumnos</BackLink>
        <PageHeader
          title={nombre}
          description={
            <span className="flex flex-wrap gap-1.5">
              <span
                className={cn(chip, alumno.modalidad === "distancia" ? "bg-pink text-bordo-dark" : "bg-line text-aubergine")}
              >
                {MODALIDADES[alumno.modalidad].label}
              </span>
              <span className={cn(chip, estado.className)}>{estado.label}</span>
            </span>
          }
          actions={
            <>
              {profe.esAdmin ? (
                <AlumnoAcciones alumno={{ id: alumno.id, nombre, estado: alumno.estado }} />
              ) : null}
              <Button asChild size="md">
                <Link href={`/panel/alumnos/${alumno.id}/editar`}>
                  <Pencil aria-hidden="true" />
                  Editar
                </Link>
              </Button>
            </>
          }
        />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <PanelCard title="Datos">
            <Lista
              filas={[
                ["WhatsApp", alumno.whatsapp],
                ["Email", alumno.email],
                ["Edad", años === null ? null : `${años} años`],
                ["Nacimiento", fechaCorta(alumno.fecha_nacimiento)],
                ["Empezó", fechaCorta(alumno.empezo_el)],
              ]}
            />
          </PanelCard>
          <PanelCard title="Entrenamiento">
            {alumno.modalidad === "distancia" ? (
              <Lista
                filas={[
                  ["Objetivo", alumno.objetivo],
                  ["Fecha de la carrera", fechaCorta(alumno.fecha_objetivo)],
                  ["Días que puede entrenar", alumno.dias.length ? diasTexto(alumno.dias) : null],
                  ["Hace cuánto corre", alumno.experiencia],
                  ["Km por semana", alumno.km_semanales === null ? null : `${alumno.km_semanales} km`],
                ]}
              />
            ) : (
              <Lista filas={[["Días que va a la pista", alumno.dias.length ? diasTexto(alumno.dias) : null]]} />
            )}
          </PanelCard>
        </div>

        <div className="flex flex-col gap-4">
          <PanelCard title="Profes">
            {profes.length ? (
              <ul className="flex flex-col gap-1">
                {profes.map((p) => (
                  <li key={p.id}>
                    {p.nombre}
                    {p.id === profe.id ? <span className="text-muted-foreground"> (vos)</span> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="font-medium text-[#861A10]">Todavía no tiene profe asignado.</p>
            )}
            {profe.esAdmin ? null : <p className="text-xs text-muted-foreground">Los profes los asigna el admin.</p>}
          </PanelCard>
          <PanelCard title="Salud">
            <Texto valor={alumno.lesiones} vacio="Sin lesiones ni molestias cargadas." />
          </PanelCard>
          <PanelCard title="Notas del equipo">
            <Texto valor={alumno.notas_equipo} vacio="Sin notas." />
            <p className="text-xs text-muted-foreground">El alumno nunca ve estas notas.</p>
          </PanelCard>
        </div>
      </div>
    </>
  );
}

function Lista({ filas }: { filas: [string, string | null][] }) {
  return (
    <dl className="flex flex-col">
      {filas.map(([label, valor]) => (
        <div key={label} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 border-t border-line py-2 first:border-t-0 first:pt-0">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className={cn("text-right", !valor && "text-muted-foreground")}>{valor ?? "Sin cargar"}</dd>
        </div>
      ))}
    </dl>
  );
}

function Texto({ valor, vacio }: { valor: string | null; vacio: string }) {
  return valor ? <p className="whitespace-pre-line">{valor}</p> : <p className="text-muted-foreground">{vacio}</p>;
}
