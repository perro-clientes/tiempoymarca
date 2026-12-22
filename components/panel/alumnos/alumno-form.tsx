"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveAlumno, type AlumnoFieldErrors, type AlumnoFormState, type AlumnoValores } from "@/app/panel/alumnos/actions";
import { FormError } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DIAS, MODALIDADES, type AlumnoRow, type Modalidad } from "@/lib/alumnos";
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
};

const initialState: AlumnoFormState = { status: "idle" };

/** Formulario del alumno: alta y edición. Los campos de entrenamiento cambian según la modalidad. */
export function AlumnoForm({ alumno, profeIds = [], profes, esAdmin, volverA }: Props) {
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
                    required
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

            {modalidad === "distancia" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  name="objetivo"
                  label="Objetivo"
                  maxLength={120}
                  defaultValue={v.objetivo}
                  error={e?.objetivo}
                  hint="Por ejemplo, la carrera que prepara."
                />
                <Field
                  name="fecha_objetivo"
                  label="Fecha de la carrera"
                  type="date"
                  defaultValue={v.fecha_objetivo}
                  error={e?.fecha_objetivo}
                />
                <Dias label="Días que puede entrenar" dias={dias} max={7} />
                <Field
                  name="experiencia"
                  label="Hace cuánto corre"
                  maxLength={60}
                  defaultValue={v.experiencia}
                  error={e?.experiencia}
                />
                <Field
                  name="km_semanales"
                  label="Km por semana hoy"
                  inputMode="numeric"
                  maxLength={3}
                  defaultValue={v.km_semanales}
                  error={e?.km_semanales}
                />
              </div>
            ) : modalidad === "presencial" ? (
              <Dias label="Días que va a la pista" dias={dias} max={6} />
            ) : (
              <p className="text-muted-foreground">Elegí la modalidad para ver sus datos de entrenamiento.</p>
            )}
          </PanelCard>
        </div>

        <div className="flex flex-col gap-4">
          {esAdmin ? <ProfesField profes={profes} elegidos={v.profes} error={e?.profes} /> : null}
          <PanelCard title="Salud">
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

function ProfesField({ profes, elegidos, error }: { profes: ProfeOpcion[]; elegidos: string[]; error?: string }) {
  return (
    <PanelCard title="Profes">
      <fieldset className="flex flex-col gap-1" aria-describedby={error ? "profes-error" : "profes-ayuda"}>
        <legend id="profes-ayuda" className="mb-2 text-muted-foreground">
          Solo ven a este alumno los profes que marques (y los admin).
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
};

function Field({ name, label, type = "text", required, maxLength, inputMode, defaultValue, error, hint }: FieldProps) {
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
    profes: profeIds,
  };
}
