import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { PlanesPestanas } from "@/components/panel/planes/planes-pestanas";
import { Button } from "@/components/ui/button";
import { nombresDeProfes } from "@/lib/alumnos-data";
import { getCurrentProfe } from "@/lib/auth/profe";
import { kmSemana, kmTexto, leerSemanas } from "@/lib/planes";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Plantillas de planes" };

const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const sinAcentos = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const fecha = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", timeZone: "America/Argentina/Buenos_Aires" });

/** La biblioteca de plantillas del equipo: la ven todos los profes. */
export default async function Page({ searchParams }: PageProps<"/panel/planes">) {
  const [profe, params] = await Promise.all([getCurrentProfe(), searchParams]);
  const ver = uno(params.ver) === "mias" ? "mias" : "todas";
  const q = uno(params.q).trim().slice(0, 60);

  const supabase = await createClient();
  const [{ data, error }, nombres] = await Promise.all([
    supabase.from("plantillas").select("id, nombre, descripcion, semanas, creado_por, updated_at").order("updated_at", { ascending: false }),
    nombresDeProfes(),
  ]);
  if (error) console.error("[plantillas] No se pudo leer la lista:", error.message);

  const busca = sinAcentos(q);
  const plantillas = (data ?? [])
    .filter((p) => ver === "todas" || p.creado_por === profe.id)
    .filter((p) => !busca || sinAcentos(`${p.nombre} ${p.descripcion}`).includes(busca));

  const href = (cambios: Record<string, string>) => {
    const s = new URLSearchParams({ ...(ver === "mias" ? { ver } : {}), ...(q ? { q } : {}), ...cambios });
    for (const [k, v] of [...s]) if (!v || (k === "ver" && v === "todas")) s.delete(k);
    const t = s.toString();
    return `/panel/planes${t ? `?${t}` : ""}`;
  };

  return (
    <>
      <PageHeader
        title="Planes"
        description="Plantillas para armar planes más rápido. Sirven para alumnos a distancia y para grupos presenciales."
        actions={
          <Button asChild size="md">
            <Link href="/panel/planes/nueva">
              <Plus aria-hidden="true" />
              Nueva plantilla
            </Link>
          </Button>
        }
      />
      <PlanesPestanas activa="plantillas" />

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ["todas", "Todas"],
            ["mias", "Las mías"],
          ] as const
        ).map(([valor, label]) => (
          <Link
            key={valor}
            href={href({ ver: valor })}
            aria-current={ver === valor ? "page" : undefined}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              ver === valor ? "bg-bordo text-white" : "bg-white text-aubergine ring-1 ring-line hover:bg-pink",
            )}
          >
            {label}
          </Link>
        ))}
        <form action="/panel/planes" className="relative ml-auto">
          {ver === "mias" ? <input type="hidden" name="ver" value="mias" /> : null}
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            name="q"
            defaultValue={q}
            aria-label="Buscar plantilla"
            placeholder="Buscar plantilla"
            className="h-9 w-56 rounded-full border border-line bg-white pl-8 pr-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </form>
      </div>

      {error ? (
        <p role="alert" className="rounded-lg bg-[#FADBD6] px-3 py-2.5 text-sm font-medium text-[#861A10]">
          No pudimos cargar las plantillas. Probá de nuevo en unos minutos.
        </p>
      ) : plantillas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white p-6 text-muted-foreground">
          {q || ver === "mias" ? (
            "No hay plantillas con ese filtro."
          ) : (
            <>Todavía no hay plantillas. Armá una con “Nueva plantilla”, o desde el plan de un alumno con “Guardar como plantilla”.</>
          )}
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {plantillas.map((p) => {
            const semanas = leerSemanas(p.semanas);
            const sesiones = semanas.reduce((n, s) => n + s.sesiones.length, 0);
            const km = semanas.reduce((n, s) => n + kmSemana(s), 0);
            const autor = p.creado_por === profe.id ? "Vos" : (p.creado_por && nombres.get(p.creado_por)) || "Otro profe";
            return (
              <li key={p.id}>
                <Link
                  href={`/panel/planes/${p.id}`}
                  className="flex h-full flex-col gap-1.5 rounded-2xl border border-line bg-white p-5 transition-colors hover:border-bordo/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="font-display text-lg font-extrabold leading-tight text-ink">{p.nombre}</span>
                  {p.descripcion ? <span className="text-sm text-muted-foreground">{p.descripcion}</span> : null}
                  <span className="mt-auto flex flex-wrap gap-x-3 pt-1 text-xs font-bold text-aubergine">
                    <span>
                      {semanas.length} {semanas.length === 1 ? "semana" : "semanas"}
                    </span>
                    <span>{sesiones} sesiones</span>
                    {km ? <span>{kmTexto(Math.round(km))} en total</span> : null}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {autor} · actualizada el {fecha.format(new Date(p.updated_at)).replace(/\./g, "")}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
