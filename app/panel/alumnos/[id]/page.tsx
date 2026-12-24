import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText, MessageCircle, Pencil } from "lucide-react";
import { AlumnoAcciones } from "@/components/panel/alumnos/alumno-acciones";
import { InteresadoAcciones } from "@/components/panel/alumnos/interesado-acciones";
import { FichaPestanas } from "@/components/panel/alumnos/ficha-pestanas";
import { BackLink } from "@/components/panel/back-link";
import { PageHeader } from "@/components/panel/page-header";
import { PanelCard } from "@/components/panel/panel-card";
import { Button } from "@/components/ui/button";
import {
  APTO_MEDICO,
  ESTADOS,
  LUGAR_MEDIDO,
  LUGARES,
  REGISTROS,
  diasTexto,
  edad,
  esInteresado,
  etiqueta,
  fechaCorta,
  leerMarcas,
  modalidadTexto,
  nombreCompleto,
  vecesTexto,
} from "@/lib/alumnos";
import { leerAlumno, nombresDeProfes, profesAsignables } from "@/lib/alumnos-data";
import { getCurrentProfe } from "@/lib/auth/profe";
import { whatsappLink } from "@/lib/leads/whatsapp";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Ficha del alumno" };

const chip = "inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold";
const TZ = "America/Argentina/Buenos_Aires";
const fechaHora = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
const hoyEnArgentina = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());

// Ficha de un alumno o de un interesado (llegó por el link y todavía no es alumno).
export default async function Page({ params }: PageProps<"/panel/alumnos/[id]">) {
  const [{ id }, profe] = await Promise.all([params, getCurrentProfe()]);
  const [alumno, nombres] = await Promise.all([leerAlumno(id), nombresDeProfes()]);
  if (!alumno) notFound();

  const interesado = esInteresado(alumno.estado);
  const profesAsignar = interesado && profe.esAdmin ? await profesAsignables() : [];

  const nombre = nombreCompleto(alumno);
  const profes = alumno.profeIds
    .map((pid) => ({ id: pid, nombre: nombres.get(pid) ?? "" }))
    .filter((p) => p.nombre)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  const estado = ESTADOS[alumno.estado];
  const años = edad(alumno.fecha_nacimiento);
  const marcas = leerMarcas(alumno.mejores_marcas);
  const distancia = alumno.modalidad === "distancia";
  const vinoPor = alumno.referido_por
    ? `Link de ${nombres.get(alumno.referido_por) || "un profe"}`
    : alumno.origen === "link"
      ? "Link general"
      : null;

  const editar = (
    <Button asChild size="md" variant={interesado ? "outline" : "default"}>
      <Link href={`/panel/alumnos/${alumno.id}/editar`}>
        <Pencil aria-hidden="true" />
        Editar
      </Link>
    </Button>
  );

  return (
    <>
      <div className="flex flex-col gap-2">
        {interesado ? (
          <BackLink href="/panel/alumnos/interesados">Interesados</BackLink>
        ) : (
          <BackLink href="/panel/alumnos">Alumnos</BackLink>
        )}
        <PageHeader
          title={nombre}
          description={
            <span className="flex flex-wrap gap-1.5">
              <span
                className={cn(
                  chip,
                  alumno.modalidad === "distancia"
                    ? "bg-pink text-bordo-dark"
                    : alumno.modalidad === "presencial"
                      ? "bg-line text-aubergine"
                      : "bg-[#F1E8EB] text-muted-foreground",
                )}
              >
                {interesado && !alumno.modalidad ? "No sabe la modalidad" : modalidadTexto(alumno.modalidad)}
              </span>
              <span className={cn(chip, estado.className)}>{estado.label}</span>
              {interesado ? <span className={cn(chip, "bg-white text-muted-foreground ring-1 ring-line")}>Interesado</span> : null}
            </span>
          }
          actions={
            interesado ? (
              <>
                {alumno.whatsapp ? (
                  <Button asChild size="md" variant="outline">
                    <a href={whatsappLink(alumno.whatsapp)} target="_blank" rel="noopener noreferrer">
                      <MessageCircle aria-hidden="true" />
                      Escribirle
                    </a>
                  </Button>
                ) : null}
                {editar}
                {profe.esAdmin && alumno.estado === "descartado" ? (
                  <AlumnoAcciones alumno={{ id: alumno.id, nombre, estado: alumno.estado }} />
                ) : null}
              </>
            ) : (
              <>
                {profe.esAdmin ? <AlumnoAcciones alumno={{ id: alumno.id, nombre, estado: alumno.estado }} /> : null}
                {editar}
              </>
            )
          }
        />
      </div>

      {interesado ? null : <FichaPestanas id={alumno.id} activa="datos" />}

      {interesado && esInteresado(alumno.estado) ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3">
          <p className="text-muted-foreground">
            {vinoPor ? <span className="font-bold text-ink">{vinoPor}</span> : "Cargado en el panel"}
            {" · "}llegó el {fechaHora.format(new Date(alumno.created_at)).replace(/\./g, "")}
          </p>
          <InteresadoAcciones
            interesado={{ id: alumno.id, nombre: alumno.nombre, estado: alumno.estado, modalidad: alumno.modalidad }}
            esAdmin={profe.esAdmin}
            profes={profesAsignar}
            profeIds={alumno.profeIds}
            hoy={hoyEnArgentina()}
          />
        </div>
      ) : null}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <PanelCard title="Datos">
            <Lista
              filas={[
                ["WhatsApp", alumno.whatsapp],
                ["Email", alumno.email],
                ["Edad", años === null ? null : `${años} años`],
                ["Nacimiento", fechaCorta(alumno.fecha_nacimiento)],
                ...(interesado ? [] : ([["Empezó", fechaCorta(alumno.empezo_el)]] as [string, string | null][])),
              ]}
            />
          </PanelCard>
          <PanelCard title="Entrenamiento">
            <Lista
              filas={[
                ["Objetivo", alumno.objetivo],
                ["Fecha de la carrera", fechaCorta(alumno.fecha_objetivo)],
                ["Veces por semana", vecesTexto(alumno.veces_por_semana)],
                [
                  alumno.modalidad === "presencial" ? "Días que va a la pista" : "Días que puede entrenar",
                  alumno.dias.length ? diasTexto(alumno.dias) : null,
                ],
                ...((distancia || !alumno.modalidad
                  ? [
                      ["Km por semana", alumno.km_semanales === null ? null : `${alumno.km_semanales} km`],
                      ["Dónde entrena", [alumno.lugar_tipo.map((l) => etiqueta(LUGARES, l)).join(", "), alumno.lugar].filter(Boolean).join(" · ") || null],
                      ["Recorrido medido", etiqueta(LUGAR_MEDIDO, alumno.lugar_medido)],
                    ]
                  : []) as [string, string | null][]),
              ]}
            />
          </PanelCard>
          <PanelCard title="Cómo corre">
            <Lista
              filas={[
                ["Experiencia", alumno.experiencia],
                [
                  "Registra con",
                  [alumno.registro.map((r) => etiqueta(REGISTROS, r)).join(", "), alumno.registro_detalle]
                    .filter(Boolean)
                    .join(" · ") || null,
                ],
              ]}
            />
            <div className="flex flex-col gap-1.5 border-t border-line pt-2">
              <p className="text-muted-foreground">Mejores marcas</p>
              {marcas.length ? (
                <ul className="flex flex-wrap gap-1.5">
                  {marcas.map((m, i) => (
                    <li key={i} className="rounded-lg bg-cream px-2.5 py-1">
                      <span className="text-muted-foreground">{m.distancia}</span> <span className="font-bold">{m.tiempo}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted-foreground">Sin cargar</p>
              )}
            </div>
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
            ) : interesado ? (
              <p className="text-muted-foreground">Llegó por el link general: lo asigna el admin al pasarlo a alumno.</p>
            ) : (
              <p className="font-medium text-[#861A10]">Todavía no tiene profe asignado.</p>
            )}
            {profe.esAdmin ? null : <p className="text-xs text-muted-foreground">Los profes los asigna el admin.</p>}
          </PanelCard>
          <PanelCard title="Salud">
            <Lista filas={[["Apto médico", etiqueta(APTO_MEDICO, alumno.apto_medico)]]} />
            {alumno.apto_medico_archivo ? (
              // Abre un link temporal al archivo (el bucket es privado).
              <a
                href={`/panel/alumnos/${alumno.id}/apto`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-fit items-center gap-1.5 font-bold text-bordo hover:underline"
              >
                <FileText aria-hidden className="size-4" />
                Ver la copia del apto
              </a>
            ) : null}
            <Texto valor={alumno.lesiones} vacio="Sin lesiones ni molestias cargadas." />
          </PanelCard>
          {alumno.mensaje ? (
            <PanelCard title="Lo que agregó">
              <Texto valor={alumno.mensaje} vacio="" />
            </PanelCard>
          ) : null}
          <PanelCard title="Notas del equipo">
            <Texto valor={alumno.notas_equipo} vacio="Sin notas." />
            <p className="text-xs text-muted-foreground">El alumno nunca ve estas notas.</p>
          </PanelCard>
          {alumno.origen === "link" ? (
            <PanelCard title="Cómo llegó">
              <Lista
                filas={[
                  ["Vino por", vinoPor],
                  ["Llenó el formulario", fechaHora.format(new Date(alumno.created_at)).replace(/\./g, "")],
                  [
                    "Aceptó la privacidad",
                    alumno.acepto_privacidad_at
                      ? fechaHora.format(new Date(alumno.acepto_privacidad_at)).replace(/\./g, "")
                      : null,
                  ],
                ]}
              />
            </PanelCard>
          ) : null}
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
