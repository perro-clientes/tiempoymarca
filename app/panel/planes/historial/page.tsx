import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { FiltroSelect } from "@/components/panel/filtro-select";
import { PageHeader } from "@/components/panel/page-header";
import { PlanesPestanas } from "@/components/panel/planes/planes-pestanas";
import { nombreCompleto } from "@/lib/alumnos";
import { nombresDeProfes } from "@/lib/alumnos-data";
import { getCurrentProfe } from "@/lib/auth/profe";
import { finDelPlan, leerSemanas, planVigente, rangoSemana } from "@/lib/planes";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Historial de planes" };

const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const sinAcentos = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const chip = "inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold";
const ddmm = (f: string) => rangoSemana(f, 0).split(" al ")[0];
const LIMITE = 300;

/** Todos los planes que ve el profe (el admin, todos), del más nuevo al más viejo. */
export default async function Page({ searchParams }: PageProps<"/panel/planes/historial">) {
  const [profe, params] = await Promise.all([getCurrentProfe(), searchParams]);
  const estado = ["enviado", "borrador"].includes(uno(params.estado)) ? uno(params.estado) : "todos";
  const de = uno(params.de);
  const q = uno(params.q).trim().slice(0, 60);

  const supabase = await createClient();
  const [{ data, error }, nombres] = await Promise.all([
    supabase
      .from("planes")
      .select("id, nombre, desde, estado, semanas, creado_por, alumno_id, alumnos(nombre, apellido), plantillas(nombre)")
      .order("desde", { ascending: false })
      .limit(LIMITE),
    nombresDeProfes(),
  ]);
  if (error) console.error("[planes] No se pudo leer el historial:", error.message);
  const todos = data ?? [];

  // El plan que ve hoy cada alumno, para marcarlo.
  const vigentes = new Set<string>();
  for (const alumnoId of new Set(todos.map((p) => p.alumno_id))) {
    const v = planVigente(todos.filter((p) => p.alumno_id === alumnoId));
    if (v) vigentes.add(v.id);
  }

  const busca = sinAcentos(q);
  const planes = todos
    .filter((p) => estado === "todos" || p.estado === estado)
    .filter((p) => !de || p.creado_por === de)
    .filter((p) => !busca || sinAcentos(`${p.alumnos ? nombreCompleto(p.alumnos) : ""} ${p.nombre}`).includes(busca));

  const autores = [...new Set(todos.map((p) => p.creado_por).filter((x): x is string => Boolean(x)))]
    .map((id) => ({ id, nombre: id === profe.id ? "Vos" : nombres.get(id) || "Otro profe" }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  const href = (cambios: Record<string, string>) => {
    const s = new URLSearchParams({ estado, de, q, ...cambios });
    for (const [k, v] of [...s]) if (!v || v === "todos") s.delete(k);
    const t = s.toString();
    return `/panel/planes/historial${t ? `?${t}` : ""}`;
  };

  return (
    <>
      <PageHeader title="Planes" description="Todos los planes de tus alumnos, del más nuevo al más viejo." />
      <PlanesPestanas activa="historial" />

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ["todos", "Todos"],
            ["enviado", "Enviados"],
            ["borrador", "Borradores"],
          ] as const
        ).map(([valor, label]) => (
          <Link
            key={valor}
            href={href({ estado: valor })}
            aria-current={estado === valor ? "page" : undefined}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              estado === valor ? "bg-bordo text-white" : "bg-white text-aubergine ring-1 ring-line hover:bg-pink",
            )}
          >
            {label}
          </Link>
        ))}
        {autores.length > 1 ? (
          <FiltroSelect
            label="Armó"
            valor={de || "todos"}
            opciones={[{ valor: "todos", label: "Cualquiera", href: href({ de: "" }) }, ...autores.map((a) => ({ valor: a.id, label: a.nombre, href: href({ de: a.id }) }))]}
          />
        ) : null}
        <form action="/panel/planes/historial" className="relative ml-auto">
          {estado !== "todos" ? <input type="hidden" name="estado" value={estado} /> : null}
          {de ? <input type="hidden" name="de" value={de} /> : null}
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            name="q"
            defaultValue={q}
            aria-label="Buscar por alumno o plan"
            placeholder="Buscar alumno o plan"
            className="h-9 w-56 rounded-full border border-line bg-white pl-8 pr-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </form>
      </div>

      {error ? (
        <p role="alert" className="rounded-lg bg-[#FADBD6] px-3 py-2.5 text-sm font-medium text-[#861A10]">
          No pudimos cargar los planes. Probá de nuevo en unos minutos.
        </p>
      ) : planes.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line bg-white p-6 text-muted-foreground">
          {todos.length ? "No hay planes con ese filtro." : "Todavía no hay planes."}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-line text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-bold">Alumno</th>
                <th scope="col" className="px-4 py-2.5 font-bold">Plan</th>
                <th scope="col" className="px-4 py-2.5 font-bold">Fechas</th>
                <th scope="col" className="px-4 py-2.5 font-bold">Armó</th>
                <th scope="col" className="px-4 py-2.5 font-bold">Estado</th>
              </tr>
            </thead>
            <tbody>
              {planes.map((p) => {
                const semanas = leerSemanas(p.semanas).length;
                return (
                  <tr key={p.id} className="border-b border-line last:border-0 hover:bg-cream">
                    <td className="px-4 py-2.5 font-bold text-ink">
                      <Link href={`/panel/alumnos/${p.alumno_id}/plan`} className="hover:text-bordo">
                        {p.alumnos ? nombreCompleto(p.alumnos) : "—"}
                      </Link>
                    </td>
                    <td className="px-4 py-2.5">
                      <Link href={`/panel/alumnos/${p.alumno_id}/plan/${p.id}`} className="font-bold text-bordo hover:underline">
                        {p.nombre}
                      </Link>
                      {p.plantillas ? <span className="block text-xs text-muted-foreground">De la plantilla “{p.plantillas.nombre}”</span> : null}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-muted-foreground">
                      {ddmm(p.desde)} al {ddmm(finDelPlan(p.desde, semanas))}
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      {p.creado_por === profe.id ? "Vos" : (p.creado_por && nombres.get(p.creado_por)) || "—"}
                    </td>
                    <td className="px-4 py-2.5">
                      {vigentes.has(p.id) ? (
                        <span className={cn(chip, "bg-[#E1F0E8] text-[#1B5238]")}>El que ve ahora</span>
                      ) : p.estado === "borrador" ? (
                        <span className={cn(chip, "bg-line text-aubergine")}>Borrador</span>
                      ) : (
                        <span className={cn(chip, "bg-white text-muted-foreground ring-1 ring-line")}>Enviado</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {todos.length === LIMITE ? <p className="text-xs text-muted-foreground">Se muestran los {LIMITE} planes más recientes.</p> : null}
    </>
  );
}
