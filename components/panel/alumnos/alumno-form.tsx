"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { saveAlumno, type AlumnoFieldErrors, type AlumnoFormState, type AlumnoValores } from "@/app/panel/alumnos/actions";
import { FormError } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  APTO_MEDICO,
  DIAS,
  DISTANCIAS_MARCA,
  EXPERIENCIAS,
  LUGAR_MEDIDO,
  LUGARES,
  MODALIDADES,
  REGISTROS,
  VECES_POR_SEMANA,
  alEscribirTiempo,
  leerMarcas,
  type AlumnoRow,
  type Marca,
  type Modalidad,
} from "@/lib/alumnos";
import type { ProfeOpcion } from "@/lib/alumnos-data";
import { cn } from "@/lib/utils";
import { PanelCard } from "../panel-card";

type Props = {
  /** Sin alumno es un alta. */
  alumno?: AlumnoRow;
  /** Profes asignados hoy (en la edición). */
  profeIds?: string[];
  /** Solo el admin asigna profes: para el resto viene vacío y no se muestra la sección. */
  profes: ProfeOpcion[];
  esAdmin: boolean;
  /** Para volver: la lista en el alta, la ficha en la edición. */
  volverA: string;
  /** Llegó por el link y todavía no es alumno: puede seguir sin modalidad y sin profe. */
  interesado?: boolean;
};

const initialState: AlumnoFormState = { status: "idle" };

/** Formulario del alumno: alta y edición. Los campos de entrenamiento cambian según la modalidad. */
export function AlumnoForm({ alumno, profeIds = [], profes, esAdmin, volverA, interesado = false }: Props) {
  const [state, action, pending] = useActionState(saveAlumno, initialState);
  const [modalidad, setModalidad] = useState<Modalidad | null>(alumno?.modalidad ?? null);
  const e = state.status === "error" ? state.fieldErrors : undefined;
  // Valores iniciales: lo último que se mandó (si volvió con error) o lo guardado.
  const v = state.status === "error" ? state.valores : desdeAlumno(alumno, profeIds);
  const dias = v.dias.map(Number);

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      {alumno ? <input type="hidden" name="id" value={alumno.id} /> : null}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <PanelCard title="Datos">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field name="nombre" label="Nombre" required maxLength={60} defaultValue={v.nombre} error={e?.nombre} />
              <Field name="apellido" label="Apellido" required maxLength={60} defaultValue={v.apellido} error={e?.apellido} />
              <Field name="whatsapp" label="WhatsApp" type="tel" maxLength={30} defaultValue={v.whatsapp} error={e?.whatsapp} />
              <Field name="email" label="Email" type="email" maxLength={254} defaultValue={v.email} error={e?.email} />
              <Field
                name="fecha_nacimiento"
                label="Fecha de nacimiento"
                type="date"
                defaultValue={v.fecha_nacimiento}
                error={e?.fecha_nacimiento}
              />
              <Field name="empezo_el" label="Empezó el" type="date" defaultValue={v.empezo_el} error={e?.empezo_el} />
            </div>
          </PanelCard>

          <PanelCard title="Modalidad">
            <fieldset className="grid gap-2 sm:grid-cols-2" aria-describedby={e?.modalidad ? "modalidad-error" : undefined}>
              <legend className="sr-only">Modalidad</legend>
              {(Object.keys(MODALIDADES) as Modalidad[]).map((m) => (
                <label
                  key={m}
                  className={cn(
                    "flex cursor-pointer items-start gap-2.5 rounded-xl border-2 bg-white p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                    modalidad === m ? "border-bordo bg-[#FBF0F5]" : "border-line hover:border-[#9C8590]",
                  )}
                >
                  <input
                    type="radio"
                    name="modalidad"
                    value={m}
                    required={!interesado}
                    checked={modalidad === m}
                    onChange={() => setModalidad(m)}
                    className="mt-1 accent-bordo"
                  />
                  <span>
                    <span className="block font-bold">{MODALIDADES[m].label}</span>
                    <span className="block text-xs text-muted-foreground">{MODALIDADES[m].detalle}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            {e?.modalidad ? <ErrorText id="modalidad-error">{e.modalidad}</ErrorText> : null}

            {modalidad ? null : (
              <p className="text-muted-foreground">
                {interesado ? "Todavía no eligió. Se define al pasarlo a alumno." : "Elegí la modalidad."}
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                name="objetivo"
                label="Objetivo"
                maxLength={120}
                defaultValue={v.objetivo}
                error={e?.objetivo}
                hint="Por ejemplo, la carrera que prepara."
              />
              <Field name="fecha_objetivo" label="Fecha de la carrera" type="date" defaultValue={v.fecha_objetivo} error={e?.fecha_objetivo} />
              <SelectField
                name="veces_por_semana"
                label="Veces por semana"
                defaultValue={v.veces_por_semana}
                error={e?.veces_por_semana}
                opciones={VECES_POR_SEMANA.map((n) => [String(n), n === 6 ? "6 o más" : String(n)])}
              />
              {modalidad === "distancia" ? (
                <Field
                  name="km_semanales"
                  label="Km por semana hoy"
                  inputMode="numeric"
                  maxLength={3}
                  defaultValue={v.km_semanales}
                  error={e?.km_semanales}
                />
              ) : null}
              <Dias
                label={modalidad === "presencial" ? "Días que va a la pista" : "Días que puede entrenar"}
                dias={dias}
                max={modalidad === "presencial" ? 6 : 7}
              />
              {modalidad !== "presencial" ? (
                <>
                  <fieldset className="sm:col-span-2">
                    <legend className="mb-1.5 text-sm font-medium">
                      Dónde entrena <span className="font-normal text-muted-foreground">(puede ser más de uno)</span>
                    </legend>
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      {Object.entries(LUGARES).map(([valor, label]) => (
                        <label key={valor} className="flex min-h-9 cursor-pointer items-center gap-2">
                          <input
                            type="checkbox"
                            name="lugar_tipo"
                            value={valor}
                            defaultChecked={v.lugar_tipo.includes(valor)}
                            className="size-4 accent-bordo"
                          />
                          {label}
                        </label>
                      ))}
                    </div>
                    {e?.lugar_tipo ? (
                      <p className="mt-1 text-sm font-medium text-[#861A10]">{e.lugar_tipo}</p>
                    ) : null}
                  </fieldset>
                  <Field name="lugar" label="Lugar" maxLength={120} defaultValue={v.lugar} error={e?.lugar} />
                  <SelectField
                    name="lugar_medido"
                    label="¿Está medido o marcado?"
                    defaultValue={v.lugar_medido}
                    error={e?.lugar_medido}
                    opciones={Object.entries(LUGAR_MEDIDO)}
                  />
                </>
              ) : null}
            </div>
          </PanelCard>

          <PanelCard title="Cómo corre">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                name="experiencia"
                label="Experiencia"
                maxLength={60}
                defaultValue={v.experiencia}
                error={e?.experiencia}
                list="experiencias"
              />
              <datalist id="experiencias">
                {EXPERIENCIAS.map((x) => (
                  <option key={x} value={x} />
                ))}
              </datalist>
              <Field
                name="registro_detalle"
                label="Reloj o app"
                maxLength={120}
                defaultValue={v.registro_detalle}
                error={e?.registro_detalle}
              />
              <fieldset className="sm:col-span-2">
                <legend className="mb-1.5 text-sm font-medium">
                  Cómo registra sus entrenamientos <span className="font-normal text-muted-foreground">(opcional)</span>
                </legend>
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  {Object.entries(REGISTROS).map(([valor, label]) => (
                    <label key={valor} className="flex min-h-9 cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        name="registro"
                        value={valor}
                        defaultChecked={v.registro.includes(valor)}
                        className="size-4 accent-bordo"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
            <MarcasField key={JSON.stringify(v.mejores_marcas)} marcas={v.mejores_marcas} error={e?.mejores_marcas} />
          </PanelCard>
        </div>

        <div className="flex flex-col gap-4">
          {esAdmin ? <ProfesField profes={profes} elegidos={v.profes} error={e?.profes} interesado={interesado} /> : null}
          <PanelCard title="Salud">
            <SelectField
              name="apto_medico"
              label="Apto médico vigente"
              defaultValue={v.apto_medico}
              error={e?.apto_medico}
              opciones={Object.entries(APTO_MEDICO)}
            />
            <TextField
              name="lesiones"
              label="Lesiones o molestias"
              maxLength={1000}
              defaultValue={v.lesiones}
              error={e?.lesiones}
            />
          </PanelCard>
          <PanelCard title="Notas del equipo">
            <TextField
              name="notas_equipo"
              label="Notas"
              maxLength={2000}
              defaultValue={v.notas_equipo}
              error={e?.notas_equipo}
              hint="El alumno nunca ve estas notas."
            />
          </PanelCard>
        </div>
      </div>

      {state.status === "error" ? <FormError>{state.message}</FormError> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="md" disabled={pending}>
          {pending ? "Guardando…" : alumno ? "Guardar cambios" : "Guardar alumno"}
        </Button>
        <Button asChild size="md" variant="outline">
          <Link href={volverA}>Cancelar</Link>
        </Button>
      </div>
    </form>
  );
}

function ProfesField({
  profes,
  elegidos,
  error,
  interesado,
}: {
  profes: ProfeOpcion[];
  elegidos: string[];
  error?: string;
  interesado: boolean;
}) {
  return (
    <PanelCard title="Profes">
      <fieldset className="flex flex-col gap-1" aria-describedby={error ? "profes-error" : "profes-ayuda"}>
        <legend id="profes-ayuda" className="mb-2 text-muted-foreground">
          {interesado
            ? "Solo lo ven los profes que marques (y los admin). Puede quedar sin profe hasta pasarlo a alumno."
            : "Solo ven a este alumno los profes que marques (y los admin)."}
        </legend>
        {profes.map((p) => (
          <label key={p.id} className="flex min-h-9 cursor-pointer items-center gap-2.5">
            <input
              type="checkbox"
              name="profes"
              value={p.id}
              defaultChecked={elegidos.includes(p.id)}
              className="size-4 accent-bordo"
            />
            {p.nombre}
          </label>
        ))}
      </fieldset>
      {error ? <ErrorText id="profes-error">{error}</ErrorText> : null}
    </PanelCard>
  );
}

function Dias({ label, dias, max }: { label: string; dias: number[]; max: 6 | 7 }) {
  return (
    <fieldset className="sm:col-span-2">
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {DIAS.filter((d) => d.value <= max).map((d) => (
          <label key={d.value} className="cursor-pointer">
            <input type="checkbox" name="dias" value={d.value} defaultChecked={dias.includes(d.value)} className="peer sr-only" />
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-11 items-center justify-center rounded-lg border border-[#9C8590] bg-white text-sm font-bold transition-colors peer-checked:border-bordo peer-checked:bg-bordo peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
            >
              {d.corto}
            </span>
            <span className="sr-only">{d.largo}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

type FieldProps = {
  name: keyof AlumnoFieldErrors;
  label: string;
  type?: string;
  required?: boolean;
  maxLength?: number;
  inputMode?: "numeric";
  defaultValue?: string | null;
  error?: string;
  hint?: string;
  /** Id de un <datalist> con sugerencias. */
  list?: string;
};

function Field({ name, label, type = "text", required, maxLength, inputMode, defaultValue, error, hint, list }: FieldProps) {
  const describedBy = [hint ? `${name}-hint` : null, error ? `${name}-error` : null].filter(Boolean).join(" ");
  return (
    <div className="grid content-start gap-1.5">
      <Label htmlFor={name}>
        {label}
        {required ? null : <span className="font-normal text-muted-foreground"> (opcional)</span>}
      </Label>
      <Input
        className="h-10 text-sm"
        id={name}
        name={name}
        type={type}
        required={required}
        maxLength={maxLength}
        inputMode={inputMode}
        list={list}
        autoComplete="off"
        defaultValue={defaultValue ?? ""}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
      />
      {hint ? (
        <p id={`${name}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? <ErrorText id={`${name}-error`}>{error}</ErrorText> : null}
    </div>
  );
}

type SelectFieldProps = Pick<FieldProps, "name" | "label" | "defaultValue" | "error"> & {
  opciones: [string, string][];
};

function SelectField({ name, label, defaultValue, error, opciones }: SelectFieldProps) {
  return (
    <div className="grid content-start gap-1.5">
      <Label htmlFor={name}>
        {label}
        <span className="font-normal text-muted-foreground"> (opcional)</span>
      </Label>
      <select
        id={name}
        name={name}
        defaultValue={defaultValue ?? ""}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-error` : undefined}
        className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <option value="">Sin cargar</option>
        {opciones.map(([valor, texto]) => (
          <option key={valor} value={valor}>
            {texto}
          </option>
        ))}
      </select>
      {error ? <ErrorText id={`${name}-error`}>{error}</ErrorText> : null}
    </div>
  );
}

const MAX_MARCAS = 8;

/** Mejores marcas: distancia y tiempo, con filas que se suman y se sacan. */
function MarcasField({ marcas, error }: { marcas: Marca[]; error?: string }) {
  const inicial = marcas.length ? marcas : [{ distancia: "", tiempo: "" }];
  const [filas, setFilas] = useState(() => inicial.map((m, i) => ({ key: i, ...m })));
  const siguiente = useRef(inicial.length);
  return (
    <fieldset className="flex flex-col gap-2 border-t border-line pt-3" aria-describedby={error ? "mejores_marcas-error" : "marcas-ayuda"}>
      <legend className="sr-only">Mejores marcas</legend>
      <p className="text-sm font-medium">
        Mejores marcas <span className="font-normal text-muted-foreground">(opcional)</span>
      </p>
      <p id="marcas-ayuda" className="-mt-1 text-xs text-muted-foreground">
        Tiempo como 24:30 o 1:45:30.
      </p>
      {filas.map((f, i) => (
        <div key={f.key} className="flex items-center gap-2">
          <label htmlFor={`marca-distancia-${f.key}`} className="sr-only">
            Distancia de la marca {i + 1}
          </label>
          <select
            id={`marca-distancia-${f.key}`}
            name="marca_distancia"
            defaultValue={f.distancia}
            className="h-10 w-28 shrink-0 rounded-lg border border-input bg-card px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">Distancia</option>
            {[...new Set([...DISTANCIAS_MARCA, ...(f.distancia ? [f.distancia] : [])])].map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
          <label htmlFor={`marca-tiempo-${f.key}`} className="sr-only">
            Tiempo de la marca {i + 1}
          </label>
          <Input
            id={`marca-tiempo-${f.key}`}
            name="marca_tiempo"
            defaultValue={f.tiempo}
            inputMode="numeric"
            placeholder="Tiempo"
            maxLength={8}
            onChange={alEscribirTiempo}
            autoComplete="off"
            className="h-10 min-w-0 flex-1 text-sm"
          />
          <button
            type="button"
            onClick={() => setFilas((prev) => prev.filter((x) => x.key !== f.key))}
            aria-label={`Sacar la marca ${i + 1}`}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-pink hover:text-bordo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      ))}
      {filas.length < MAX_MARCAS ? (
        <button
          type="button"
          onClick={() => setFilas((prev) => [...prev, { key: siguiente.current++, distancia: "", tiempo: "" }])}
          className="inline-flex w-fit items-center gap-1.5 text-sm font-bold text-bordo hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Plus aria-hidden="true" className="size-4" />
          Sumar marca
        </button>
      ) : null}
      {error ? <ErrorText id="mejores_marcas-error">{error}</ErrorText> : null}
    </fieldset>
  );
}

function TextField({ name, label, maxLength, defaultValue, error, hint }: Omit<FieldProps, "type" | "required" | "inputMode">) {
  const describedBy = [hint ? `${name}-hint` : null, error ? `${name}-error` : null].filter(Boolean).join(" ");
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={name} className="sr-only">
        {label}
      </Label>
      <Textarea
        id={name}
        name={name}
        rows={3}
        maxLength={maxLength}
        defaultValue={defaultValue ?? ""}
        className="text-sm"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
      />
      {hint ? (
        <p id={`${name}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? <ErrorText id={`${name}-error`}>{error}</ErrorText> : null}
    </div>
  );
}

function ErrorText({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <p id={id} className="text-sm font-medium text-[#861A10]">
      {children}
    </p>
  );
}

function desdeAlumno(alumno: AlumnoRow | undefined, profeIds: string[]): AlumnoValores {
  const s = (x: string | number | null | undefined) => (x == null ? "" : String(x));
  return {
    nombre: s(alumno?.nombre),
    apellido: s(alumno?.apellido),
    whatsapp: s(alumno?.whatsapp),
    email: s(alumno?.email),
    fecha_nacimiento: s(alumno?.fecha_nacimiento),
    empezo_el: s(alumno?.empezo_el),
    modalidad: s(alumno?.modalidad),
    dias: (alumno?.dias ?? []).map(String),
    objetivo: s(alumno?.objetivo),
    fecha_objetivo: s(alumno?.fecha_objetivo),
    experiencia: s(alumno?.experiencia),
    km_semanales: s(alumno?.km_semanales),
    lesiones: s(alumno?.lesiones),
    notas_equipo: s(alumno?.notas_equipo),
    veces_por_semana: s(alumno?.veces_por_semana),
    mejores_marcas: leerMarcas(alumno?.mejores_marcas),
    registro: alumno?.registro ?? [],
    registro_detalle: s(alumno?.registro_detalle),
    lugar_tipo: alumno?.lugar_tipo ?? [],
    lugar: s(alumno?.lugar),
    lugar_medido: s(alumno?.lugar_medido),
    apto_medico: s(alumno?.apto_medico),
    profes: profeIds,
  };
}
