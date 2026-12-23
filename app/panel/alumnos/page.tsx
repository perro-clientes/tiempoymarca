import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { AlumnosFiltros, type Filtros } from "@/components/panel/alumnos/alumnos-filtros";
import { AlumnosPestanas } from "@/components/panel/alumnos/alumnos-pestanas";
import { AlumnosTabla, type AlumnoFila } from "@/components/panel/alumnos/alumnos-tabla";
import { PageHeader } from "@/components/panel/page-header";
import { Button } from "@/components/ui/button";
import { ESTADOS_ALUMNO, tieneModalidad } from "@/lib/alumnos";
import { cantidadesPestanas, nombresDeProfes, profesAsignables } from "@/lib/alumnos-data";
import { getCurrentProfe } from "@/lib/auth/profe";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Alumnos" };

const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

// El admin ve a todos los alumnos; el resto de los profes, solo los suyos (lo resuelve la base).
export default async function Page({ searchParams }: PageProps<"/panel/alumnos">) {
  const profe = await getCurrentProfe();
  const params = await searchParams;
  const filtros: Filtros = {
    ver: profe.esAdmin && uno(params.ver) === "mios" ? "mios" : "todos",
    modalidad: ["distancia", "presencial"].includes(uno(params.modalidad))
      ? (uno(params.modalidad) as Filtros["modalidad"])
      : "todas",
    estado: uno(params.estado) === "baja" ? "baja" : "actuales",
    q: uno(params.q).trim().slice(0, 60),
  };

  const supabase = await createClient();
  const [{ data, error }, nombres, profes, cantidades] = await Promise.all([
    supabase
      .from("alumnos")
      .select("id, nombre, apellido, modalidad, estado, objetivo, dias, alumno_profes(profe_id)")
      .in("estado", [...ESTADOS_ALUMNO])
      .order("nombre")
      .order("apellido"),
    nombresDeProfes(),
    profe.esAdmin ? profesAsignables() : Promise.resolve([]),
    cantidadesPestanas(),
  ]);
  if (error) console.error("[alumnos] No se pudo leer la lista:", error.message);

  const todos: AlumnoFila[] = (data ?? []).filter(tieneModalidad).map((a) => {
    const profeIds = a.alumno_profes.map((ap) => ap.profe_id);
    return {
      id: a.id,
      nombre: a.nombre,
      apellido: a.apellido,
      modalidad: a.modalidad,
      estado: a.estado,
      objetivo: a.objetivo,
      dias: a.dias,
      profeIds,
      profes: profeIds.map((id) => nombres.get(id) ?? "").filter(Boolean).sort((x, y) => x.localeCompare(y, "es")),
    };
  });

  const actuales = todos.filter((a) => a.estado !== "baja");
  const busqueda = normalizar(filtros.q);
  const visibles = todos.filter(
    (a) =>
      (filtros.estado === "baja" ? a.estado === "baja" : a.estado !== "baja") &&
      (filtros.ver === "todos" || a.profeIds.includes(profe.id)) &&
      (filtros.modalidad === "todas" || a.modalidad === filtros.modalidad) &&
      (!busqueda || normalizar(`${a.nombre} ${a.apellido}`).includes(busqueda)),
  );

  return (
    <>
      <PageHeader
        title="Alumnos"
        description={error ? undefined : resumen(actuales, profe.esAdmin)}
        actions={
          profe.esAdmin ? (
            <Button asChild size="md">
              <Link href="/panel/alumnos/nuevo">
                <Plus aria-hidden="true" />
                Alumno nuevo
              </Link>
            </Button>
          ) : undefined
        }
      />
      <AlumnosPestanas activa="alumnos" cantidades={{ alumnos: actuales.length, interesados: cantidades.interesados }} />
      {error ? (
        <p role="alert" className="rounded-lg bg-[#FADBD6] px-3 py-2.5 text-sm font-medium text-[#861A10]">
          No pudimos cargar los alumnos. Probá de nuevo en unos minutos.
        </p>
      ) : (
        <>
          <AlumnosFiltros
            filtros={filtros}
            esAdmin={profe.esAdmin}
            cantidades={{
              mios: actuales.filter((a) => a.profeIds.includes(profe.id)).length,
              todos: actuales.length,
            }}
          />
          <AlumnosTabla
            key={JSON.stringify(filtros)}
            alumnos={visibles}
            esAdmin={profe.esAdmin}
            profes={profes}
            vacio={mensajeVacio(todos.length, profe.esAdmin)}
          />
        </>
      )}
    </>
  );
}

function normalizar(s: string) {
  return s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

function resumen(actuales: AlumnoFila[], esAdmin: boolean) {
  const n = actuales.length;
  const distancia = actuales.filter((a) => a.modalidad === "distancia").length;
  const base = esAdmin ? `${n} ${n === 1 ? "alumno" : "alumnos"}` : `Tenés ${n} ${n === 1 ? "alumno" : "alumnos"}`;
  if (n === 0) return base;
  return `${base}: ${distancia} a distancia y ${n - distancia} ${n - distancia === 1 ? "presencial" : "presenciales"}`;
}

function mensajeVacio(total: number, esAdmin: boolean) {
  if (total > 0) return "Ningún alumno coincide con estos filtros.";
  return esAdmin
    ? "Todavía no hay alumnos. Cargá el primero con “Alumno nuevo”."
    : "Todavía no tenés alumnos asignados. Los asigna el admin.";
}
