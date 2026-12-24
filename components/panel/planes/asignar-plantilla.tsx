"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Check, Copy, MessageCircle, Search, Users } from "lucide-react";
import { asignarPlantilla, type Asignacion } from "@/app/panel/planes/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { whatsappLink } from "@/lib/leads/whatsapp";
import { mensajePlan, proximoLunes, type DiasModo, type Semana } from "@/lib/planes";
import { cn } from "@/lib/utils";

export type AlumnoOpcion = { id: string; nombre: string; modalidad: "distancia" | "presencial" | null };

type Props = {
  plantillaId: string | null;
  datos: { nombre: string; dias_modo: DiasModo; semanas: Semana[] };
  alumnos: AlumnoOpcion[];
};

const FILTROS = [
  { valor: "todos", label: "Todos" },
  { valor: "distancia", label: "A distancia" },
  { valor: "presencial", label: "Presencial" },
] as const;

/** Crea un plan para cada alumno elegido con lo que hay en el editor. Cada uno queda con su copia. */
export function AsignarPlantilla({ plantillaId, datos, alumnos }: Props) {
  const [abierto, setAbierto] = useState(false);
  const [resultado, setResultado] = useState<{ asignaciones: Asignacion[]; enviados: boolean } | null>(null);

  return (
    <>
      <Button type="button" size="md" onClick={() => setAbierto(true)}>
        <Users aria-hidden="true" />
        Asignar a alumnos
      </Button>
      <Dialog
        open={abierto}
        onOpenChange={(open) => {
          setAbierto(open);
          if (!open) setResultado(null);
        }}
      >
        <DialogContent className="max-h-[92svh] max-w-lg overflow-y-auto rounded-2xl bg-white">
          {resultado ? (
            <Resultado {...resultado} plan={datos.nombre} onCerrar={() => setAbierto(false)} />
          ) : (
            <Elegir plantillaId={plantillaId} datos={datos} alumnos={alumnos} onListo={setResultado} />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Elegir({ plantillaId, datos, alumnos, onListo }: Props & { onListo: (r: { asignaciones: Asignacion[]; enviados: boolean }) => void }) {
  const [desde, setDesde] = useState(() => proximoLunes());
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]["valor"]>("todos");
  const [q, setQ] = useState("");
  const [elegidos, setElegidos] = useState<Set<string>>(new Set());
  const [enviar, setEnviar] = useState(false);
  const [errores, setErrores] = useState<{ message: string; lista?: string[] } | null>(null);
  const [pending, start] = useTransition();

  const visibles = useMemo(() => {
    const busca = sinAcentos(q);
    return alumnos.filter((a) => (filtro === "todos" || a.modalidad === filtro) && (!busca || sinAcentos(a.nombre).includes(busca)));
  }, [alumnos, filtro, q]);

  const alternar = (id: string) =>
    setElegidos((prev) => {
      const s = new Set(prev);
      if (s.has(id)) s.delete(id);
      else s.add(id);
      return s;
    });

  const n = elegidos.size;

  function confirmar() {
    setErrores(null);
    start(async () => {
      const r = await asignarPlantilla({ plantillaId, datos, desde, alumnoIds: [...elegidos], enviar });
      if (!r.ok) setErrores({ message: r.message, lista: r.errores });
      else onListo({ asignaciones: r.asignaciones, enviados: enviar });
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1 pr-6">
        <DialogTitle className="font-display text-xl font-extrabold text-ink">Asignar “{datos.nombre || "sin nombre"}”</DialogTitle>
        <DialogDescription className="text-sm text-muted-foreground">
          Cada alumno recibe su propia copia: después podés ajustar el plan de cada uno sin tocar la plantilla.
        </DialogDescription>
      </div>

      <div className="grid gap-1.5">
        <label htmlFor="asignar-desde" className="text-sm font-bold text-ink">
          Empieza el
        </label>
        <input
          id="asignar-desde"
          type="date"
          value={desde}
          onChange={(e) => setDesde(e.target.value)}
          className="h-10 w-44 rounded-md border border-input bg-white px-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-bold text-ink">Alumnos</legend>
        <div className="flex flex-wrap items-center gap-2">
          {FILTROS.map((f) => (
            <button
              key={f.valor}
              type="button"
              aria-pressed={filtro === f.valor}
              onClick={() => setFiltro(f.valor)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                filtro === f.valor ? "bg-bordo text-white" : "bg-line text-aubergine hover:bg-pink",
              )}
            >
              {f.label}
            </button>
          ))}
          <div className="relative ml-auto">
            <Search aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              aria-label="Buscar alumno"
              placeholder="Buscar"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="h-8 w-36 rounded-full border border-input bg-white pl-8 pr-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>
        <div className="flex gap-3 text-xs">
          <button
            type="button"
            className="font-bold text-bordo underline-offset-2 hover:underline"
            onClick={() => setElegidos((prev) => new Set([...prev, ...visibles.map((a) => a.id)]))}
          >
            Elegir los {visibles.length} de la lista
          </button>
          {n ? (
            <button type="button" className="font-bold text-muted-foreground underline-offset-2 hover:underline" onClick={() => setElegidos(new Set())}>
              Sacar todos
            </button>
          ) : null}
        </div>
        <ul className="max-h-60 overflow-y-auto rounded-xl border border-line">
          {visibles.length ? (
            visibles.map((a) => (
              <li key={a.id} className="border-b border-line last:border-0">
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-cream">
                  <input type="checkbox" checked={elegidos.has(a.id)} onChange={() => alternar(a.id)} className="size-4 accent-[#861F52]" />
                  <span className="flex-1 text-sm text-ink">{a.nombre}</span>
                  {a.modalidad ? (
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", a.modalidad === "distancia" ? "bg-pink text-bordo-dark" : "bg-line text-aubergine")}>
                      {a.modalidad === "distancia" ? "A distancia" : "Presencial"}
                    </span>
                  ) : null}
                </label>
              </li>
            ))
          ) : (
            <li className="px-3 py-4 text-sm text-muted-foreground">No hay alumnos con ese filtro.</li>
          )}
        </ul>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-bold text-ink">¿Cómo los creamos?</legend>
        {(
          [
            [false, "Como borrador", "Los revisás y los enviás desde la ficha de cada alumno."],
            [true, "Enviar ya", "Los ven en su link y te armamos el mensaje para cada uno."],
          ] as const
        ).map(([valor, titulo, ayuda]) => (
          <label key={titulo} className={cn("flex cursor-pointer gap-3 rounded-xl border px-3 py-2.5", enviar === valor ? "border-bordo bg-pink/40" : "border-line")}>
            <input type="radio" name="asignar-modo" checked={enviar === valor} onChange={() => setEnviar(valor)} className="mt-1 accent-[#861F52]" />
            <span className="flex flex-col">
              <span className="text-sm font-bold text-ink">{titulo}</span>
              <span className="text-xs text-muted-foreground">{ayuda}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {errores ? (
        <div role="alert" className="rounded-lg bg-[#FADBD6] px-3 py-2 text-sm font-medium text-[#861A10]">
          <p>{errores.message}</p>
          {errores.lista?.length ? (
            <ul className="list-disc pl-5">
              {errores.lista.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <Button type="button" size="md" className="self-start" disabled={pending || !n} onClick={confirmar}>
        {pending ? "Creando…" : !n ? "Elegí al menos un alumno" : `${enviar ? "Enviar" : "Crear"} ${n} ${n === 1 ? "plan" : "planes"}`}
      </Button>
    </div>
  );
}

function Resultado({ asignaciones, enviados, plan, onCerrar }: { asignaciones: Asignacion[]; enviados: boolean; plan: string; onCerrar: () => void }) {
  const n = asignaciones.length;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1 pr-6">
        <DialogTitle className="font-display text-xl font-extrabold text-ink">
          {enviados ? `Enviamos ${n} ${n === 1 ? "plan" : "planes"}` : `Creamos ${n} ${n === 1 ? "borrador" : "borradores"}`}
        </DialogTitle>
        <DialogDescription className="text-sm text-muted-foreground">
          {enviados ? "Ya los ven en su link. Avisale a cada uno por WhatsApp." : "Todavía no los ven. Revisalos y envialos desde cada plan."}
        </DialogDescription>
      </div>
      <ul className="flex flex-col divide-y divide-line rounded-xl border border-line">
        {asignaciones.map((a) => (
          <li key={a.planId} className="flex flex-wrap items-center gap-2 px-3 py-2">
            <span className="mr-auto text-sm font-bold text-ink">{a.nombre}</span>
            {enviados ? (
              a.envio ? (
                <MensajeAcciones mensaje={mensajePlan({ nombre: a.envio.alumno, plan, url: a.envio.url })} whatsapp={a.envio.whatsapp} />
              ) : (
                <span className="text-xs text-[#861A10]">No pudimos armar su link</span>
              )
            ) : null}
            <Link href={`/panel/alumnos/${a.alumnoId}/plan/${a.planId}`} className="text-xs font-bold text-bordo underline-offset-2 hover:underline">
              Abrir plan
            </Link>
          </li>
        ))}
      </ul>
      <Button type="button" size="md" variant="outline" className="self-start" onClick={onCerrar}>
        Listo
      </Button>
    </div>
  );
}

function MensajeAcciones({ mensaje, whatsapp }: { mensaje: string; whatsapp: string | null }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <>
      {whatsapp ? (
        <a
          href={`${whatsappLink(whatsapp)}?text=${encodeURIComponent(mensaje)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-full bg-bordo px-2.5 py-1 text-xs font-bold text-white hover:bg-bordo-dark"
        >
          <MessageCircle aria-hidden="true" className="size-3.5" />
          WhatsApp
        </a>
      ) : null}
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(mensaje);
            setCopiado(true);
            setTimeout(() => setCopiado(false), 2000);
          } catch {
            // Sin permiso para copiar: queda el link de WhatsApp o "Abrir plan".
          }
        }}
        className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-xs font-bold text-aubergine hover:border-bordo/50"
      >
        {copiado ? <Check aria-hidden="true" className="size-3.5" /> : <Copy aria-hidden="true" className="size-3.5" />}
        <span aria-live="polite">{copiado ? "Copiado" : "Copiar mensaje"}</span>
      </button>
    </>
  );
}

const sinAcentos = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
