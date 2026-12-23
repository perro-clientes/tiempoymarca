import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { AlumnosPorProfe } from "@/components/panel/dashboard/alumnos-por-profe";
import { Cumpleanos } from "@/components/panel/dashboard/cumpleanos";
import { Numeros } from "@/components/panel/dashboard/numeros";
import { PageHeader } from "@/components/panel/page-header";
import { Button } from "@/components/ui/button";
import { ESTADOS_ALUMNO, tieneModalidad } from "@/lib/alumnos";
import { profesAsignables } from "@/lib/alumnos-data";
import { getCurrentProfe } from "@/lib/auth/profe";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };

const TZ = "America/Argentina/Buenos_Aires";

// Resumen con lo que hay hoy en la base. Cada módulo nuevo (pagos, eventos, entrenamientos)
// suma acá su tarjeta. El admin ve a todos los alumnos; el resto, solo los suyos (lo resuelve la base).
export default async function Page() {
  const profe = await getCurrentProfe();
  const supabase = await createClient();
  const [{ data, error }, { count: interesadosNuevos }, profes] = await Promise.all([
    supabase
      .from("alumnos")
      .select("id, nombre, apellido, modalidad, estado, fecha_nacimiento, created_at, alumno_profes(profe_id)")
      .in("estado", [...ESTADOS_ALUMNO]),
    // Interesados que nadie contactó todavía: el admin ve todos; cada profe, los de su link.
    supabase.from("alumnos").select("id", { count: "exact", head: true }).eq("estado", "nuevo"),
    profe.esAdmin ? profesAsignables() : Promise.resolve([]),
  ]);
  if (error) console.error("[dashboard] No se pudieron leer los alumnos:", error.message);

  // Hoy en Argentina, como "2026-12-23".
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
  const fechaLarga = new Intl.DateTimeFormat("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: TZ,
  }).format(new Date());

  const alumnos = (data ?? []).filter(tieneModalidad).map((a) => ({ ...a, profeIds: a.alumno_profes.map((ap) => ap.profe_id) }));
  const actuales = alumnos.filter((a) => a.estado !== "baja");
  const activos = actuales.filter((a) => a.estado === "activo");
  const mes = hoy.slice(0, 7);
  const delMes = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(iso)).slice(0, 7);

  return (
    <>
      <PageHeader
        title={profe.nombre ? `Hola, ${profe.nombre}` : "Hola"}
        description={fechaLarga.charAt(0).toUpperCase() + fechaLarga.slice(1)}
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
      {error ? (
        <p role="alert" className="rounded-lg bg-[#FADBD6] px-3 py-2.5 text-sm font-medium text-[#861A10]">
          No pudimos cargar el resumen. Probá de nuevo en unos minutos.
        </p>
      ) : (
        <>
          <Numeros
            activos={activos.length}
            distancia={activos.filter((a) => a.modalidad === "distancia").length}
            enPausa={actuales.filter((a) => a.estado === "pausado").length}
            nuevosDelMes={actuales.filter((a) => delMes(a.created_at) === mes).length}
            sinProfe={profe.esAdmin ? actuales.filter((a) => a.profeIds.length === 0).length : null}
            interesadosNuevos={interesadosNuevos ?? 0}
          />
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <Cumpleanos alumnos={actuales} hoy={hoy} />
            {profe.esAdmin ? (
              <AlumnosPorProfe
                profes={profes.map((p) => ({
                  ...p,
                  alumnos: actuales.filter((a) => a.profeIds.includes(p.id)).length,
                }))}
              />
            ) : null}
          </div>
        </>
      )}
    </>
  );
}
