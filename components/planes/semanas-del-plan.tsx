"use client";

import { useState } from "react";
import { BookOpen } from "lucide-react";
import type { Guia } from "@/lib/guias";
import { diaTexto, kmSemana, kmTexto, marcarCambios, rangoSemana, sesionAnterior, type DiasModo, type Semana } from "@/lib/planes";
import { cn } from "@/lib/utils";
import { GuiaTexto } from "./guia-texto";

type Props = { semanas: Semana[]; desde: string; modo: DiasModo; inicial: number; guias: Guia[] };

/** Las semanas del plan, una por vez. Arranca en la semana que toca hoy. */
export function SemanasDelPlan({ semanas, desde, modo, inicial, guias }: Props) {
  const [i, setI] = useState(inicial);
  const semana = semanas[i];
  if (!semana) return null;
  const km = kmSemana(semana);

  return (
    <section aria-labelledby="semana-titulo" className="flex flex-col gap-3">
      {semanas.length > 1 ? (
        <div role="tablist" aria-label="Semanas del plan" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          {semanas.map((s, k) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={k === i}
              onClick={() => setI(k)}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-1.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                k === i ? "bg-bordo text-white" : "bg-white text-aubergine hover:bg-pink",
              )}
            >
              Semana {k + 1}
              {k === inicial ? <span className="sr-only"> (esta semana)</span> : null}
            </button>
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id="semana-titulo" className="font-display text-xl font-extrabold">
          Semana {i + 1}
          {i === inicial ? <span className="ml-2 align-middle text-xs font-bold uppercase tracking-wide text-bordo">Esta semana</span> : null}
        </h2>
        <p className="text-sm text-muted-foreground">
          {rangoSemana(desde, i)}
          {km ? ` · ${kmTexto(km)}` : ""}
        </p>
      </div>
      {semana.nota ? <p className="rounded-xl bg-white px-3 py-2 text-[15px]">{semana.nota}</p> : null}

      {semana.sesiones.length ? (
        <ul className="flex flex-col gap-3">
          {semana.sesiones.map((s, j) => {
            const guia = guias.find((g) => g.id === s.guia_id);
            const anterior = sesionAnterior(semanas, i, j);
            return (
              <li key={s.id} className="flex flex-col gap-1.5 rounded-2xl bg-white p-4">
                <p className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <span className="font-bold text-ink">
                    {diaTexto(modo, s.dia)}
                    {s.tipo ? <span className="text-bordo"> · {s.tipo}</span> : null}
                  </span>
                  {s.km ? <span className="text-sm text-muted-foreground">{kmTexto(s.km)}</span> : null}
                </p>
                <p className="text-[15px] leading-relaxed">
                  {marcarCambios(s.trabajo, anterior?.trabajo).map((t, k) =>
                    t.cambio ? (
                      <mark key={k} className="rounded bg-pink px-0.5 text-ink">
                        {t.texto}
                      </mark>
                    ) : (
                      <span key={k}>{t.texto}</span>
                    ),
                  )}
                </p>
                {s.indicacion ? <p className="text-[15px] font-medium text-[#1F4E8C]">{s.indicacion}</p> : null}
                {guia ? (
                  <details className="group mt-1">
                    <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-sm font-bold text-bordo marker:hidden">
                      <BookOpen aria-hidden="true" className="size-4" />
                      Guía: {guia.titulo}
                    </summary>
                    <GuiaTexto contenido={guia.contenido} className="mt-2 rounded-xl bg-cream p-3 text-sm" />
                  </details>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-muted-foreground">Esta semana no tiene sesiones.</p>
      )}
      {i > 0 ? <p className="text-xs text-muted-foreground">En rosa, lo que cambia respecto a la semana anterior.</p> : null}
    </section>
  );
}
