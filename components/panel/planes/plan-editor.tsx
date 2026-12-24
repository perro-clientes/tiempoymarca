"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { BookmarkPlus, Copy, Plus, Trash2, X } from "lucide-react";
import { borrarPlan, guardarPlan, type EnvioPlan } from "@/app/panel/alumnos/planes-actions";
import { borrarPlantilla, guardarPlantilla } from "@/app/panel/planes/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  MAX_SEMANAS,
  MAX_SESIONES,
  TIPOS_SESION,
  diaTexto,
  kmSemana,
  kmTexto,
  marcarCambios,
  opcionesDia,
  rangoSemana,
  sesionAnterior,
  type DiasModo,
  type PlanDatos,
  type Semana,
  type Sesion,
} from "@/lib/planes";
import { cn } from "@/lib/utils";
import { AsignarPlantilla, type AlumnoOpcion } from "./asignar-plantilla";
import { EnviarPlanDialog } from "./enviar-plan-dialog";

export type PlanParaEditar = {
  id: string | null;
  nombre: string;
  /** Solo plantillas. */
  descripcion?: string;
  /** Solo planes (las plantillas no tienen fecha). */
  desde: string;
  dias_modo: DiasModo;
  semanas: Semana[];
  estado: "borrador" | "enviado";
};

/** Una plantilla o un plan que se puede usar de base para uno nuevo. */
export type PlanCopiable = {
  id: string;
  etiqueta: string;
  /** Plantillas, Planes de este alumno, Planes de otros alumnos… */
  grupo: string;
  /** Si es una plantilla, su id: queda anotado en el plan que sale de ella. */
  plantillaId: string | null;
  dias_modo: DiasModo;
  semanas: Semana[];
};

/** Qué se está editando: el plan de un alumno o una plantilla del equipo. */
export type Destino =
  | { tipo: "plan"; alumnoId: string }
  | { tipo: "plantilla"; puedeEditar: boolean; autor: string | null; alumnos: AlumnoOpcion[] };

type Props = {
  destino: Destino;
  plan: PlanParaEditar;
  guias: { id: string; titulo: string }[];
  copiables?: PlanCopiable[];
};

const campo =
  "w-full rounded-md border border-input bg-white px-2.5 py-1.5 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const uuid = () => crypto.randomUUID();

const sesionVacia = (dia: number): Sesion => ({ id: uuid(), dia, tipo: "", trabajo: "", indicacion: "", km: null, guia_id: null });

/** Copia con ids nuevos, para que cada semana y sesión sigan siendo únicas. */
const clonarSemana = (s: Semana): Semana => ({ ...s, id: uuid(), sesiones: s.sesiones.map((x) => ({ ...x, id: uuid() })) });

/** La guía que corresponde a un tipo de sesión, por la primera palabra del título (Pasadas → pasada). */
function guiaParaTipo(tipo: string, guias: Props["guias"]) {
  const t = sinAcentos(tipo);
  if (!t) return null;
  return guias.find((g) => {
    const clave = sinAcentos(g.titulo).split(" ")[0]?.replace(/s$/, "");
    return clave && clave.length >= 4 && t.includes(clave);
  })?.id ?? null;
}

const sinAcentos = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

const foto = (p: { nombre: string; desde: string; dias_modo: DiasModo; semanas: Semana[]; descripcion?: string }) =>
  JSON.stringify([p.nombre, p.desde, p.dias_modo, p.semanas, p.descripcion ?? ""]);

export function PlanEditor({ destino, plan: inicial, guias, copiables = [] }: Props) {
  const esPlantilla = destino.tipo === "plantilla";
  const alumnoId = destino.tipo === "plan" ? destino.alumnoId : null;
  const [planId, setPlanId] = useState(inicial.id);
  const [puedeEditar, setPuedeEditar] = useState(destino.tipo === "plan" || destino.puedeEditar || !inicial.id);
  const [descripcion, setDescripcion] = useState(inicial.descripcion ?? "");
  const [plantillaOrigen, setPlantillaOrigen] = useState<string | null>(null);
  const [estado, setEstado] = useState(inicial.estado);
  const [nombre, setNombre] = useState(inicial.nombre);
  const [desde, setDesde] = useState(inicial.desde);
  const [modo, setModo] = useState<DiasModo>(inicial.dias_modo);
  const [semanas, setSemanas] = useState<Semana[]>(inicial.semanas);
  const [guardado, setGuardado] = useState(() => foto(inicial));
  const [errores, setErrores] = useState<{ message: string; lista?: string[] } | null>(null);
  const [aviso, setAviso] = useState<React.ReactNode>(null);
  const [envio, setEnvio] = useState<EnvioPlan | null>(null);
  const [pending, start] = useTransition();

  const datos: PlanDatos = { nombre, desde, dias_modo: modo, semanas };
  const actual = foto({ ...datos, descripcion });
  const sinGuardar = actual !== guardado;

  // Avisa antes de cerrar la pestaña con cambios sin guardar.
  useEffect(() => {
    if (!sinGuardar) return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [sinGuardar]);

  const editarSemana = (i: number, cambio: (s: Semana) => Semana) =>
    setSemanas((prev) => prev.map((s, k) => (k === i ? cambio(s) : s)));

  const editarSesion = (i: number, j: number, cambio: Partial<Sesion>) =>
    editarSemana(i, (s) => ({ ...s, sesiones: s.sesiones.map((x, k) => (k === j ? { ...x, ...cambio } : x)) }));

  function agregarSemana(copiar: boolean) {
    setSemanas((prev) => {
      const ultima = prev.at(-1);
      return [...prev, copiar && ultima ? { ...clonarSemana(ultima), nota: "" } : { id: uuid(), nota: "", sesiones: [sesionVacia(1)] }];
    });
  }

  function usarDeBase(id: string) {
    const base = copiables.find((c) => c.id === id);
    if (!base) return;
    if (semanas.some((s) => s.sesiones.some((x) => x.trabajo.trim())) && !window.confirm("Se reemplazan las semanas que ya cargaste. ¿Seguimos?")) return;
    setModo(base.dias_modo);
    setSemanas(base.semanas.map(clonarSemana));
    setPlantillaOrigen(base.plantillaId);
  }

  function guardar(enviar: boolean) {
    setErrores(null);
    setAviso(null);
    if (!alumnoId) return guardarComoPlantilla(puedeEditar ? planId : null);
    start(async () => {
      const r = await guardarPlan(alumnoId, planId, datos, enviar, plantillaOrigen);
      if (!r.ok) {
        setErrores({ message: r.message, lista: r.errores });
        return;
      }
      setGuardado(actual);
      if (!planId) {
        setPlanId(r.planId);
        // Cambia la dirección sin recargar: los próximos guardados editan este plan.
        window.history.replaceState(null, "", `/panel/alumnos/${alumnoId}/plan/${r.planId}`);
      }
      if (r.envio) {
        setEstado("enviado");
        setEnvio(r.envio);
      } else {
        setAviso(estado === "enviado" ? "Guardamos los cambios. El alumno ya los ve." : "Guardamos el borrador. El alumno todavía no lo ve.");
      }
    });
  }

  /**
   * Plantilla: guarda (id) o crea una nueva (null). Desde el plan de un alumno, crea una plantilla
   * nueva con lo que hay en el editor (sin tocar el plan).
   */
  function guardarComoPlantilla(id: string | null) {
    setErrores(null);
    setAviso(null);
    start(async () => {
      const r = await guardarPlantilla(id, { nombre, descripcion, dias_modo: modo, semanas });
      if (!r.ok) {
        setErrores({ message: r.message, lista: r.errores });
        return;
      }
      if (!esPlantilla) {
        setAviso(
          <>
            Guardamos la plantilla “{nombre}”.{" "}
            <Link href={`/panel/planes/${r.plantillaId}`} className="font-bold text-bordo underline">
              Verla
            </Link>
          </>,
        );
        return;
      }
      setGuardado(actual);
      const copia = !id && Boolean(planId);
      if (r.plantillaId !== planId) {
        setPlanId(r.plantillaId);
        setPuedeEditar(true);
        window.history.replaceState(null, "", `/panel/planes/${r.plantillaId}`);
      }
      setAviso(copia ? "Guardamos una copia tuya de la plantilla." : "Guardamos la plantilla.");
    });
  }

  function borrar() {
    const que = esPlantilla ? "la plantilla" : "el plan";
    if (!planId || !window.confirm(`¿Borrar ${que} “${nombre}”? No se puede deshacer.`)) return;
    start(async () => {
      const r = esPlantilla ? await borrarPlantilla(planId) : await borrarPlan(planId);
      if (r) setErrores({ message: r.message });
    });
  }

  const totalKm = useMemo(() => semanas.map(kmSemana), [semanas]);

  return (
    <div className="flex flex-col gap-4 pb-28">
      <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5">
        <div className={cn("grid gap-4", esPlantilla ? null : "sm:grid-cols-[minmax(0,1fr)_12rem]")}>
          <div className="grid gap-1.5">
            <Label htmlFor="plan-nombre">{esPlantilla ? "Nombre de la plantilla" : "Nombre del plan"}</Label>
            <Input
              id="plan-nombre"
              value={nombre}
              maxLength={60}
              placeholder={esPlantilla ? "Ej: 10K principiantes" : "Ej: Enero 2027"}
              onChange={(e) => setNombre(e.target.value)}
              className="h-10 text-sm"
            />
          </div>
          {esPlantilla ? (
            <div className="grid gap-1.5">
              <Label htmlFor="plan-descripcion">Para quién es (opcional)</Label>
              <textarea
                id="plan-descripcion"
                rows={2}
                maxLength={300}
                value={descripcion}
                placeholder="Ej: grupo de la plaza, 3 días por semana"
                onChange={(e) => setDescripcion(e.target.value)}
                className={campo}
              />
            </div>
          ) : (
            <div className="grid gap-1.5">
              <Label htmlFor="plan-desde">Empieza el</Label>
              <Input id="plan-desde" type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className="h-10 text-sm" />
            </div>
          )}
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-bold text-ink">Días de las sesiones</legend>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["libres", "Día I, Día II… (los acomoda el alumno)"],
                ["fijos", "Lunes a domingo"],
              ] as const
            ).map(([valor, label]) => (
              <label
                key={valor}
                className={cn(
                  "cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-bold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                  modo === valor ? "border-bordo bg-bordo text-white" : "border-line bg-white text-aubergine hover:border-bordo/50",
                )}
              >
                <input type="radio" name="dias_modo" value={valor} checked={modo === valor} onChange={() => setModo(valor)} className="sr-only" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        {copiables.length ? (
          <div className="grid gap-1.5 sm:max-w-md">
            <Label htmlFor="plan-base">Empezar desde una plantilla u otro plan</Label>
            <select id="plan-base" className={cn(campo, "h-10")} defaultValue="" onChange={(e) => (e.target.value ? usarDeBase(e.target.value) : null)}>
              <option value="">Vacío</option>
              {[...new Set(copiables.map((c) => c.grupo))].map((grupo) => (
                <optgroup key={grupo} label={grupo}>
                  {copiables
                    .filter((c) => c.grupo === grupo)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.etiqueta}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">Copia sus semanas y sesiones; después las ajustás.</p>
          </div>
        ) : null}
      </section>

      {semanas.map((semana, i) => (
        <section key={semana.id} aria-labelledby={`sem-${semana.id}`} className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id={`sem-${semana.id}`} className="font-display text-lg font-extrabold text-ink">
              Semana {i + 1}
              <span className="ml-2 text-sm font-bold text-muted-foreground">
                {esPlantilla ? null : rangoSemana(desde, i)}
                {totalKm[i] ? `${esPlantilla ? "" : " · "}${kmTexto(totalKm[i])}` : ""}
              </span>
            </h2>
            {semanas.length > 1 ? (
              <Button type="button" size="sm" variant="ghost" onClick={() => setSemanas((p) => p.filter((_, k) => k !== i))}>
                <Trash2 aria-hidden="true" />
                Quitar semana
              </Button>
            ) : null}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`nota-${semana.id}`} className="text-xs">
              Nota de la semana (opcional)
            </Label>
            <input
              id={`nota-${semana.id}`}
              className={campo}
              maxLength={300}
              value={semana.nota}
              placeholder="Ej: semana de descarga"
              onChange={(e) => editarSemana(i, (s) => ({ ...s, nota: e.target.value }))}
            />
          </div>

          <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {semana.sesiones.map((sesion, j) => (
              <SesionEditor
                key={sesion.id}
                sesion={sesion}
                anterior={sesionAnterior(semanas, i, j)}
                modo={modo}
                guias={guias}
                onChange={(c) => editarSesion(i, j, c)}
                onQuitar={() => editarSemana(i, (s) => ({ ...s, sesiones: s.sesiones.filter((_, k) => k !== j) }))}
              />
            ))}
            {semana.sesiones.length < MAX_SESIONES ? (
              <button
                type="button"
                onClick={() =>
                  editarSemana(i, (s) => {
                    const usados = new Set(s.sesiones.map((x) => x.dia));
                    const dia = [1, 2, 3, 4, 5, 6, 7].find((d) => !usados.has(d)) ?? 7;
                    return { ...s, sesiones: [...s.sesiones, sesionVacia(dia)] };
                  })
                }
                className="flex min-h-24 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line text-sm font-bold text-aubergine transition-colors hover:border-bordo/50 hover:text-bordo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Plus aria-hidden="true" className="size-4" />
                Agregar sesión
              </button>
            ) : null}
          </div>
        </section>
      ))}

      {semanas.length < MAX_SEMANAS ? (
        <div className="flex flex-wrap gap-2">
          {semanas.length ? (
            <Button type="button" size="md" variant="outline" onClick={() => agregarSemana(true)}>
              <Copy aria-hidden="true" />
              Agregar semana copiando la anterior
            </Button>
          ) : null}
          <Button type="button" size="md" variant="ghost" onClick={() => agregarSemana(false)}>
            <Plus aria-hidden="true" />
            Agregar semana vacía
          </Button>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {esPlantilla ? null : (
          <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => guardarComoPlantilla(null)}>
            <BookmarkPlus aria-hidden="true" />
            Guardar como plantilla
          </Button>
        )}
        {planId && puedeEditar ? (
          <Button type="button" size="sm" variant="ghost" className="text-[#861A10]" disabled={pending} onClick={borrar}>
            <Trash2 aria-hidden="true" />
            {esPlantilla ? "Borrar plantilla" : "Borrar plan"}
          </Button>
        ) : null}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:left-52">
        <div className="flex max-w-[1072px] flex-col gap-2">
          {errores ? (
            <div role="alert" className="max-h-32 overflow-y-auto rounded-lg bg-[#FADBD6] px-3 py-2 text-sm font-medium text-[#861A10]">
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
          <div className="flex flex-wrap items-center gap-2">
            <p className="mr-auto text-sm text-muted-foreground" aria-live="polite">
              {aviso && (!sinGuardar || !esPlantilla)
                ? aviso
                : sinGuardar
                  ? "Hay cambios sin guardar."
                  : destino.tipo === "plantilla"
                    ? puedeEditar
                      ? "Plantilla del equipo: la ven todos los profes."
                      : `Plantilla de ${destino.autor ?? "otro profe"}. Podés usarla o guardar una copia tuya.`
                    : estado === "enviado"
                      ? "El alumno ve este plan."
                      : "Borrador: el alumno todavía no lo ve."}
            </p>
            {destino.tipo === "plantilla" ? (
              <>
                <Button type="button" size="md" variant="outline" disabled={pending} onClick={() => guardar(false)}>
                  {pending ? "Guardando…" : puedeEditar ? "Guardar plantilla" : "Guardar una copia mía"}
                </Button>
                <AsignarPlantilla
                  plantillaId={planId}
                  datos={{ nombre, dias_modo: modo, semanas }}
                  alumnos={destino.alumnos}
                />
              </>
            ) : estado === "enviado" ? (
              <>
                <Button type="button" size="md" variant="outline" disabled={pending} onClick={() => guardar(false)}>
                  {pending ? "Guardando…" : "Guardar cambios"}
                </Button>
                <Button type="button" size="md" disabled={pending} onClick={() => guardar(true)}>
                  Guardar y avisarle
                </Button>
              </>
            ) : (
              <>
                <Button type="button" size="md" variant="outline" disabled={pending} onClick={() => guardar(false)}>
                  {pending ? "Guardando…" : "Guardar borrador"}
                </Button>
                <Button type="button" size="md" disabled={pending} onClick={() => guardar(true)}>
                  Enviar plan
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      <EnviarPlanDialog envio={envio} onClose={() => setEnvio(null)} />
    </div>
  );
}

type SesionEditorProps = {
  sesion: Sesion;
  anterior: Sesion | undefined;
  modo: DiasModo;
  guias: Props["guias"];
  onChange: (c: Partial<Sesion>) => void;
  onQuitar: () => void;
};

function SesionEditor({ sesion, anterior, modo, guias, onChange, onQuitar }: SesionEditorProps) {
  const id = sesion.id;
  const cambios = marcarCambios(sesion.trabajo, anterior?.trabajo);
  const hayCambios = anterior !== undefined && sesion.trabajo.trim() !== "" && cambios.some((t) => t.cambio);
  const [kmTexto, setKmTexto] = useState(sesion.km === null ? "" : String(sesion.km).replace(".", ","));

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-line bg-cream/60 p-3">
      <div className="flex items-center gap-2">
        <label htmlFor={`dia-${id}`} className="sr-only">
          Día
        </label>
        <select id={`dia-${id}`} className={cn(campo, "w-auto font-bold")} value={sesion.dia} onChange={(e) => onChange({ dia: Number(e.target.value) })}>
          {opcionesDia(modo).map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.label}
            </option>
          ))}
        </select>
        <label htmlFor={`tipo-${id}`} className="sr-only">
          Tipo de sesión
        </label>
        <input
          id={`tipo-${id}`}
          list="tipos-sesion"
          className={cn(campo, "font-bold")}
          maxLength={40}
          placeholder="Tipo (Pasadas, Fondo…)"
          value={sesion.tipo}
          onChange={(e) => onChange({ tipo: e.target.value })}
          onBlur={() => (sesion.guia_id ? null : onChange({ guia_id: guiaParaTipo(sesion.tipo, guias) }))}
        />
        <datalist id="tipos-sesion">
          {TIPOS_SESION.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
        <button
          type="button"
          onClick={onQuitar}
          aria-label={`Quitar la sesión del ${diaTexto(modo, sesion.dia)}`}
          className="shrink-0 rounded-full p-1.5 text-muted-foreground hover:bg-white hover:text-[#861A10] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>

      <label htmlFor={`trabajo-${id}`} className="sr-only">
        Trabajo
      </label>
      <textarea
        id={`trabajo-${id}`}
        rows={2}
        maxLength={500}
        className={campo}
        placeholder="Ej: 3km EC + 10x400 (400 trote) + 2km VC"
        value={sesion.trabajo}
        onChange={(e) => onChange({ trabajo: e.target.value })}
      />
      {hayCambios ? (
        <p className="text-xs text-muted-foreground">
          <span className="font-bold">Cambia: </span>
          {cambios.map((t, k) => (t.cambio ? <mark key={k} className="rounded bg-pink px-0.5 text-bordo-dark">{t.texto}</mark> : <span key={k}>{t.texto}</span>))}
        </p>
      ) : null}

      <label htmlFor={`ind-${id}`} className="sr-only">
        Indicación de ritmo
      </label>
      <textarea
        id={`ind-${id}`}
        rows={1}
        maxLength={300}
        className={cn(campo, "text-[#1F4E8C]")}
        placeholder="Indicación (Ej: ritmo cómodo, aprox 7'00)"
        value={sesion.indicacion}
        onChange={(e) => onChange({ indicacion: e.target.value })}
      />

      <div className="flex gap-2">
        <div className="w-24">
          <label htmlFor={`km-${id}`} className="sr-only">
            Kilómetros
          </label>
          <div className="relative">
            <input
              id={`km-${id}`}
              inputMode="decimal"
              className={cn(campo, "pr-8")}
              placeholder="Km"
              value={kmTexto}
              onChange={(e) => {
                const v = e.target.value.replace(/[^\d.,]/g, "");
                setKmTexto(v);
                const n = Number(v.replace(",", "."));
                onChange({ km: v === "" || Number.isNaN(n) ? null : n });
              }}
            />
            <span aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
              km
            </span>
          </div>
        </div>
        <label htmlFor={`guia-${id}`} className="sr-only">
          Guía para el alumno
        </label>
        <select
          id={`guia-${id}`}
          className={cn(campo, "min-w-0 flex-1")}
          value={sesion.guia_id ?? ""}
          onChange={(e) => onChange({ guia_id: e.target.value || null })}
        >
          <option value="">Sin guía</option>
          {guias.map((g) => (
            <option key={g.id} value={g.id}>
              Guía: {g.titulo}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
