import type { Metadata } from "next";
import Link from "next/link";
import { Segmento } from "@/components/panel/alumnos/alumnos-filtros";
import { FiltroSelect } from "@/components/panel/filtro-select";
import { AlumnosPestanas } from "@/components/panel/alumnos/alumnos-pestanas";
import { CopiarLink } from "@/components/panel/copiar-link";
import { PageHeader } from "@/components/panel/page-header";
import { ESTADOS, ESTADOS_INTERESADO, modalidadTexto, nombreCompleto } from "@/lib/alumnos";
import { cantidadesPestanas, nombresDeProfes } from "@/lib/alumnos-data";
import { getCurrentProfe } from "@/lib/auth/profe";
import { absoluteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Interesados" };

const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const chip = "inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold";
const TZ = "America/Argentina/Buenos_Aires";
const dia = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(iso));
const fechaCorta = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", timeZone: TZ });

/** "hoy", "ayer" o "12 dic". */
function cuando(iso: string) {
  const hoy = dia(new Date().toISOString());
  const ayer = dia(new Date(Date.now() - 86_400_000).toISOString());
  const d = dia(iso);
  return d === hoy ? "hoy" : d === ayer ? "ayer" : fechaCorta.format(new Date(iso)).replace(/\./g, "");
}

// Quienes llenaron el formulario de /sumate. El admin ve a todos; cada profe, los que llegaron
// por su link (los tiene asignados: lo resuelve la base).
export default async function Page({ searchParams }: PageProps<"/panel/alumnos/interesados">) {
  const profe = await getCurrentProfe();
  const params = await searchParams;
  const verDescartados = uno(params.estado) === "descartados";
  const vino = profe.esAdmin ? uno(params.vino) : "";

  const supabase = await createClient();
  const [{ data, error }, nombres, cantidades] = await Promise.all([
    supabase
      .from("alumnos")
      .select("id, nombre, apellido, modalidad, estado, origen, referido_por, created_at")
      .in("estado", [...ESTADOS_INTERESADO])
      .order("created_at", { ascending: false }),
    nombresDeProfes(),
    cantidadesPestanas(),
  ]);
  if (error) console.error("[interesados] No se pudo leer la lista:", error.message);

  const filas = (data ?? []).map((i) => ({
    ...i,
    vinoPor: i.referido_por
      ? `Link de ${nombres.get(i.referido_por) || "un profe"}`
      : i.origen === "link"
        ? "Link general"
        : "Cargado en el panel",
  }));
  const abiertos = filas.filter((i) => i.estado !== "descartado");
  const descartados = filas.filter((i) => i.estado === "descartado");
  const base = verDescartados ? descartados : abiertos;
  const visibles = base.filter((i) =>
    !vino ? true : vino === "general" ? !i.referido_por : i.referido_por === vino,
  );

  // Filtro "Vino por": solo los links que trajeron a alguien.
  const referentes = [...new Set(base.map((i) => i.referido_por).filter((id): id is string => Boolean(id)))]
    .map((id) => ({ id, nombre: nombres.get(id) || "Un profe" }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  if (vino && vino !== "general" && !referentes.some((r) => r.id === vino)) {
    referentes.push({ id: vino, nombre: nombres.get(vino) || "Un profe" });
  }
  const href = (cambio: { estado?: string; vino?: string }) => {
    const q = new URLSearchParams();
    const estado = cambio.estado ?? (verDescartados ? "descartados" : "");
    const v = cambio.vino ?? vino;
    if (estado) q.set("estado", estado);
    if (v) q.set("vino", v);
    const s = q.toString();
    return s ? `/panel/alumnos/interesados?${s}` : "/panel/alumnos/interesados";
  };

  const nuevos = abiertos.filter((i) => i.estado === "nuevo").length;

  return (
    <>
      <PageHeader
        title="Alumnos"
        description={
          error
            ? undefined
            : nuevos > 0
              ? `${nuevos} ${nuevos === 1 ? "interesado espera" : "interesados esperan"} que les escriban`
              : "Quienes llenaron el formulario del link."
        }
        actions={
          <>
            {profe.esAdmin ? <CopiarLink url={absoluteUrl("/sumate")} label="Copiar link general" /> : null}
            {profe.linkCodigo ? <CopiarLink url={absoluteUrl(`/sumate/${profe.linkCodigo}`)} label="Copiar mi link" /> : null}
          </>
        }
      />
      <AlumnosPestanas activa="interesados" cantidades={{ alumnos: cantidades.alumnos, interesados: abiertos.length }} />
      {profe.linkCodigo ? null : (
        <p className="text-muted-foreground">
          Para tener tu link, completá tu nombre en{" "}
          <Link href="/panel/perfil" className="font-bold text-bordo hover:underline">
            Perfil
          </Link>
          .
        </p>
      )}

      {error ? (
        <p role="alert" className="rounded-lg bg-[#FADBD6] px-3 py-2.5 text-sm font-medium text-[#861A10]">
          No pudimos cargar los interesados. Probá de nuevo en unos minutos.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Segmento
              label="Estado"
              opciones={[
                { label: `Abiertos (${abiertos.length})`, href: href({ estado: "" }), activo: !verDescartados },
                { label: `Descartados (${descartados.length})`, href: href({ estado: "descartados" }), activo: verDescartados },
              ]}
            />
            {profe.esAdmin ? (
              // Desplegable: la lista crece con cada profe que comparte su link.
              <FiltroSelect
                label="Vino por"
                valor={vino || "todos"}
                opciones={[
                  { valor: "todos", label: "Todos los links", href: href({ vino: "" }) },
                  { valor: "general", label: "Link general", href: href({ vino: "general" }) },
                  ...referentes.map((r) => ({ valor: r.id, label: `Link de ${r.nombre}`, href: href({ vino: r.id }) })),
                ]}
              />
            ) : null}
          </div>

          <div className="overflow-hidden rounded-2xl border border-line bg-white">
            {visibles.length === 0 ? (
              <p className="px-4 py-8 text-center text-muted-foreground">
                {base.length > 0
                  ? "Ningún interesado coincide con este filtro."
                  : verDescartados
                    ? "No hay interesados descartados."
                    : profe.esAdmin
                      ? "Todavía no llegó nadie por los links."
                      : "Todavía no llegó nadie por tu link. Compartilo con “Copiar mi link”."}
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="hidden border-b border-line text-xs text-muted-foreground sm:table-header-group">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 font-medium">Nombre</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Quiere</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Estado</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Vino por</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Llegó</th>
                  </tr>
                </thead>
                <tbody className="block sm:table-row-group">
                  {visibles.map((i) => (
                    <tr
                      key={i.id}
                      className="relative grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 border-t border-line px-4 py-3 first:border-t-0 hover:bg-cream sm:table-row sm:p-0"
                    >
                      <td className="min-w-0 sm:px-4 sm:py-3">
                        {/* El link cubre toda la fila. */}
                        <Link
                          href={`/panel/alumnos/${i.id}`}
                          className="block truncate font-bold text-ink after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-sm focus-visible:after:ring-2 focus-visible:after:ring-ring"
                        >
                          {nombreCompleto(i)}
                        </Link>
                      </td>
                      <td className="col-start-1 row-start-2 text-muted-foreground sm:table-cell sm:px-4 sm:py-3 sm:text-ink">
                        {modalidadTexto(i.modalidad)}
                      </td>
                      <td className="col-start-2 row-start-1 sm:table-cell sm:px-4 sm:py-3">
                        <span className={cn(chip, ESTADOS[i.estado].className)}>{ESTADOS[i.estado].label}</span>
                      </td>
                      <td className="col-start-1 row-start-3 text-xs text-muted-foreground sm:table-cell sm:px-4 sm:py-3 sm:text-sm sm:text-ink">
                        <span className="sm:hidden">Vino por: </span>
                        {i.vinoPor}
                      </td>
                      <td className="col-start-2 row-start-2 text-right text-xs text-muted-foreground sm:table-cell sm:px-4 sm:py-3 sm:text-left sm:text-sm">
                        {cuando(i.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </>
  );
}
