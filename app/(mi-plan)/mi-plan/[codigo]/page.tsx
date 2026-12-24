import type { Metadata } from "next";
import { Suspense } from "react";
import { Download } from "lucide-react";
import { SemanasDelPlan } from "@/components/planes/semanas-del-plan";
import { GuiaTexto } from "@/components/planes/guia-texto";
import { Logo } from "@/components/site/logo";
import { leerMiPlan } from "@/lib/mi-plan-data";
import { finDelPlan, hoyArgentina, rangoSemana, semanaDeHoy } from "@/lib/planes";

// Link personal: no se indexa ni manda la dirección a otros sitios.
export const metadata: Metadata = {
  title: "Mi plan",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** El plan del alumno: /mi-plan/<codigo>. Siempre el mismo link; muestra el plan que le toca. */
export default function Page({ params }: PageProps<"/mi-plan/[codigo]">) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 pb-16 pt-5 sm:px-6">
      <Logo width={92} priority />
      <Suspense fallback={<p className="text-muted-foreground">Cargando tu plan…</p>}>
        <Contenido params={params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: Pick<PageProps<"/mi-plan/[codigo]">, "params">) {
  const { codigo } = await params;
  const datos = await leerMiPlan(codigo);

  if (!datos) {
    return (
      <section className="flex flex-col gap-2 rounded-2xl bg-white p-5">
        <h1 className="font-display text-2xl font-extrabold">Este link no funciona</h1>
        <p className="text-muted-foreground">Puede que tu profe lo haya cambiado. Pedile el link nuevo.</p>
      </section>
    );
  }

  const { alumno, plan, guias } = datos;
  if (!plan || !plan.semanas.length) {
    return (
      <section className="flex flex-col gap-2 rounded-2xl bg-white p-5">
        <h1 className="font-display text-2xl font-extrabold">Hola, {alumno.nombre}</h1>
        <p className="text-muted-foreground">Tu profe todavía no te mandó un plan. Cuando lo haga, lo vas a ver en este mismo link.</p>
      </section>
    );
  }

  const hoy = hoyArgentina();
  const fin = finDelPlan(plan.desde, plan.semanas.length);
  const empieza = plan.desde > hoy;
  const guiasDeSesiones = new Set(plan.semanas.flatMap((s) => s.sesiones.map((x) => x.guia_id)));

  return (
    <>
      <header className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">Hola, {alumno.nombre}</h1>
            <p className="text-muted-foreground">
              {plan.nombre} · {rangoSemana(plan.desde, 0).split(" al ")[0]} al {rangoSemana(fin, 0).split(" al ")[0]}
            </p>
          </div>
          <a
            href={`/mi-plan/${codigo}/pdf`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-bordo px-3.5 py-1.5 text-sm font-bold text-bordo transition-colors hover:bg-bordo hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Download aria-hidden="true" className="size-4" />
            PDF
          </a>
        </div>
        {empieza ? (
          <p className="rounded-xl bg-pink px-3 py-2 text-sm font-bold text-bordo-dark">Este plan empieza el {rangoSemana(plan.desde, 0).split(" al ")[0]}.</p>
        ) : null}
        <p className="text-sm text-muted-foreground">Bajate el PDF para tenerlo aunque no tengas señal.</p>
      </header>

      <SemanasDelPlan
        semanas={plan.semanas}
        desde={plan.desde}
        modo={plan.dias_modo}
        inicial={semanaDeHoy(plan.desde, plan.semanas.length, hoy)}
        guias={guias.filter((g) => guiasDeSesiones.has(g.id))}
      />

      {guias.length ? (
        <section aria-labelledby="guias" className="flex flex-col gap-2">
          <h2 id="guias" className="font-display text-xl font-extrabold">
            Guías
          </h2>
          {guias.map((g) => (
            <details key={g.id} className="group rounded-2xl bg-white px-4 py-3 open:pb-4">
              <summary className="cursor-pointer list-none font-bold text-ink marker:hidden">
                <span className="mr-2 inline-block text-bordo transition-transform group-open:rotate-90">›</span>
                {g.titulo}
              </summary>
              <GuiaTexto contenido={g.contenido} className="mt-3" />
            </details>
          ))}
        </section>
      ) : null}
    </>
  );
}
