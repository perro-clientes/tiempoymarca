"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  Loader2,
  Plus,
  X,
} from "lucide-react";
import { Logo } from "@/components/site/logo";
import { ArchivoApto } from "./archivo-apto";
import { pages } from "@/content/pages";
import {
  alEscribirTiempo,
  DISTANCIAS_MARCA,
  EXPERIENCIAS,
  LUGAR_MEDIDO,
  LUGARES,
  REGISTROS,
  VECES_POR_SEMANA,
} from "@/lib/alumnos";
import {
  erroresDe,
  leerSumate,
  sumateSchema,
  TRAMPA,
  type SumateCampo,
  type SumateErrores,
} from "@/lib/sumate";
import { cn } from "@/lib/utils";
import { enviarSumate, type SumateState } from "./actions";

// Formulario de /sumate al estilo Typeform: una pregunta por pantalla.
// Todos los campos viven en un solo <form> (las preguntas que no se ven quedan ocultas),
// así el envío manda todo junto y el servidor valida igual que siempre.

type Seccion =
  "Sobre vos" | "Cómo corrés" | "Tu entrenamiento" | "Salud" | "Para terminar";

type Pregunta = {
  id: string;
  seccion: Seccion;
  /** Nombre corto para la lista del progreso. */
  corto: string;
  campos: SumateCampo[];
  titulo: string;
  ayuda?: string;
  opcional?: boolean;
  /** Una sola opción: al elegirla con el mouse o el dedo, pasa sola a la siguiente. */
  eleccion?: boolean;
  /** Solo para quien elige entrenar a distancia. */
  soloDistancia?: boolean;
  /** Solo para quien dice que tiene el apto médico. */
  soloAptoSi?: boolean;
};

const PREGUNTAS: Pregunta[] = [
  {
    id: "nombre",
    seccion: "Sobre vos",
    corto: "Nombre",
    campos: ["nombre", "apellido"],
    titulo: "¿Cómo te llamás?",
  },
  {
    id: "nacimiento",
    seccion: "Sobre vos",
    corto: "Fecha de nacimiento",
    campos: ["fecha_nacimiento"],
    titulo: "¿Cuándo naciste?",
  },
  {
    id: "whatsapp",
    seccion: "Sobre vos",
    corto: "WhatsApp",
    campos: ["whatsapp"],
    titulo: "¿Cuál es tu WhatsApp?",
    ayuda: "Con código de área, por ejemplo 11 1234-5678.",
  },
  {
    id: "email",
    seccion: "Sobre vos",
    corto: "Email",
    campos: ["email"],
    titulo: "¿Y tu email?",
    opcional: true,
  },
  {
    id: "experiencia",
    seccion: "Cómo corrés",
    corto: "Experiencia",
    campos: ["experiencia"],
    titulo: "¿Cuál es tu experiencia corriendo?",
    eleccion: true,
  },
  {
    id: "marcas",
    seccion: "Cómo corrés",
    corto: "Mejores marcas",
    campos: ["mejores_marcas"],
    titulo: "¿Cuáles son tus mejores marcas?",
    ayuda: "La distancia y tu mejor tiempo, por ejemplo 24:30 o 1:45:30.",
    opcional: true,
  },
  {
    id: "registro",
    seccion: "Cómo corrés",
    corto: "Cómo registrás",
    campos: ["registro", "registro_detalle"],
    titulo: "¿Cómo registrás tus entrenamientos?",
    ayuda: "Podés elegir más de una.",
    opcional: true,
  },
  {
    id: "modalidad",
    seccion: "Tu entrenamiento",
    corto: "Modalidad",
    campos: ["modalidad"],
    titulo: "¿Cómo querés entrenar?",
    eleccion: true,
  },
  {
    id: "objetivo",
    seccion: "Tu entrenamiento",
    corto: "Objetivo",
    campos: ["objetivo", "fecha_objetivo"],
    titulo: "¿Cuál es tu objetivo?",
    ayuda: "Por ejemplo, una carrera o una distancia.",
  },
  {
    id: "veces",
    seccion: "Tu entrenamiento",
    corto: "Veces por semana",
    campos: ["veces_por_semana"],
    titulo: "¿Cuántas veces por semana vas a entrenar?",
    eleccion: true,
  },
  {
    id: "lugar",
    seccion: "Tu entrenamiento",
    corto: "Dónde entrenás",
    campos: ["lugar_tipo", "lugar", "lugar_medido"],
    titulo: "¿Dónde entrenás?",
    opcional: true,
    soloDistancia: true,
  },
  {
    id: "apto",
    seccion: "Salud",
    corto: "Apto médico",
    campos: ["apto_medico"],
    titulo: "¿Tenés apto médico vigente?",
    ayuda: "Solo lo ven tus profes.",
    opcional: true,
    eleccion: true,
  },
  {
    id: "apto_archivo",
    seccion: "Salud",
    corto: "Copia del apto",
    campos: ["apto_archivo"],
    titulo: "¿Querés subir una copia de tu apto?",
    ayuda: "Una foto o un PDF. Lo guardamos en tu ficha y solo lo ven tus profes.",
    opcional: true,
    soloAptoSi: true,
  },
  {
    id: "lesiones",
    seccion: "Salud",
    corto: "Lesiones",
    campos: ["lesiones"],
    titulo: "¿Tenés alguna lesión o algo que tengamos que saber?",
    ayuda: "Solo lo ven tus profes.",
    opcional: true,
  },
  // Último paso: el mensaje (opcional) y la aceptación, juntos.
  {
    id: "final",
    seccion: "Para terminar",
    corto: "Último paso",
    campos: ["mensaje", "acepta"],
    titulo: "¿Querés agregar algo?",
  },
];

const MODALIDADES_FORM = {
  presencial: "Presencial",
  distancia: "A distancia",
  no_se: "Todavía no sé",
} as const;
const APTO_FORM = {
  si: "Sí",
  no: "No",
  tramitando: "Lo estoy tramitando",
} as const;
const MAX_MARCAS = 8;
const LETRAS = "ABCDEFGHIJ";

const inputClass =
  "w-full border-0 border-b-2 border-bordo/25 bg-transparent px-0 pb-2 text-xl text-ink placeholder:text-ink/30 focus-visible:border-bordo focus-visible:outline-none md:text-2xl aria-[invalid=true]:border-[#861A10]";

type Props = {
  /** Código del link del profe, o null en el link general. */
  codigo: string | null;
  /** Nombre del profe que compartió el link, si puede recibir alumnos. */
  invitadoPor: string | null;
};

export function SumateForm({ codigo, invitadoPor }: Props) {
  const [state, formAction, pending] = useActionState<SumateState, FormData>(
    enviarSumate,
    { status: "idle" },
  );
  const [empezo, setEmpezo] = useState(false);
  const [actual, setActual] = useState(0);
  // Preguntas que ya pasaron (con OK o eligiendo una opción), para el progreso del lateral.
  const [hechas, setHechas] = useState<Set<string>>(() => new Set());
  const [erroresCliente, setErroresCliente] = useState<SumateErrores>({});
  const [modalidad, setModalidad] = useState("");
  const [apto, setApto] = useState("");
  // Copia del apto ya preparada (las fotos se achican antes de enviarse).
  const [archivoApto, setArchivoApto] = useState<File | null>(null);
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null);
  const [preparandoArchivo, setPreparandoArchivo] = useState(false);
  const [marcas, setMarcas] = useState<number[]>([0]);
  const siguienteMarca = useRef(1);
  const formRef = useRef<HTMLFormElement>(null);
  const graciasRef = useRef<HTMLHeadingElement>(null);
  // Se eligió una opción con el mouse o el dedo (no con el teclado): ahí sí pasa sola.
  const conPuntero = useRef(false);

  const visibles = PREGUNTAS.filter(
    (p) =>
      (!p.soloDistancia || modalidad === "distancia") &&
      (!p.soloAptoSi || apto === "si"),
  );
  const pregunta = visibles[Math.min(actual, visibles.length - 1)];
  const ultima = actual >= visibles.length - 1;
  const errores: SumateErrores = {
    ...(state.status === "error" ? state.errores : undefined),
    ...erroresCliente,
    ...(errorArchivo ? { apto_archivo: errorArchivo } : undefined),
  };

  // Si el servidor marca errores, vuelve a la primera pregunta que tenga alguno
  // (se ajusta al renderizar, cuando llega una respuesta nueva).
  const [respuestaVista, setRespuestaVista] = useState(state);
  if (state !== respuestaVista) {
    setRespuestaVista(state);
    if (state.status === "error" && state.errores) {
      const conError = visibles.findIndex((p) =>
        p.campos.some((c) => state.errores?.[c]),
      );
      if (conError >= 0 && conError !== actual) setActual(conError);
    }
  }

  // Al cambiar de pregunta, el foco va al primer campo (como en Typeform).
  useEffect(() => {
    if (!empezo) return;
    const contenedor = formRef.current?.querySelector<HTMLElement>(
      `[data-pregunta="${pregunta.id}"]`,
    );
    contenedor
      ?.querySelector<HTMLElement>("input:not([type=hidden]), textarea, select")
      ?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [empezo, pregunta.id]);

  useEffect(() => {
    if (state.status === "success") graciasRef.current?.focus();
  }, [state.status]);

  // En la bienvenida, Enter también empieza.
  useEffect(() => {
    if (empezo) return;
    const alTocar = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setEmpezo(true);
      }
    };
    window.addEventListener("keydown", alTocar);
    return () => window.removeEventListener("keydown", alTocar);
  }, [empezo]);

  /** Errores de una pregunta con lo que hay escrito ahora. */
  function erroresDePregunta(p: Pregunta): SumateErrores {
    const parsed = sumateSchema.safeParse(
      leerSumate(new FormData(formRef.current!)),
    );
    if (parsed.success) return {};
    const todos = erroresDe(parsed.error);
    return Object.fromEntries(
      p.campos.filter((c) => todos[c]).map((c) => [c, todos[c]]),
    );
  }

  function avanzar() {
    if (pregunta.id === "apto_archivo" && (preparandoArchivo || errorArchivo)) return;
    const encontrados = erroresDePregunta(pregunta);
    setErroresCliente(encontrados);
    if (Object.keys(encontrados).length > 0) return;
    marcarHecha(pregunta.id);
    if (!ultima) {
      setActual((i) => i + 1);
      return;
    }
    // Última pregunta: se revisa todo y, si algo anterior falla, se vuelve ahí.
    for (let i = 0; i < visibles.length; i++) {
      const conError = erroresDePregunta(visibles[i]);
      if (Object.keys(conError).length > 0) {
        setErroresCliente(conError);
        setActual(i);
        return;
      }
    }
    const formData = new FormData(formRef.current!);
    if (archivoApto && apto === "si") formData.set("apto_archivo", archivoApto);
    startTransition(() => formAction(formData));
  }

  function marcarHecha(id: string) {
    setHechas((h) => (h.has(id) ? h : new Set(h).add(id)));
  }

  /** Desde el lateral: ir a una pregunta ya respondida o a la próxima por responder. */
  function irA(i: number) {
    setErroresCliente({});
    setActual(i);
  }

  function volver() {
    setErroresCliente({});
    setActual((i) => Math.max(0, i - 1));
  }

  /** Al elegir una opción única con el mouse o el dedo, pasa sola a la siguiente pregunta. */
  function elegido() {
    if (!conPuntero.current) return;
    conPuntero.current = false;
    setErroresCliente({});
    marcarHecha(pregunta.id);
    setTimeout(
      () => setActual((i) => Math.min(i + 1, visibles.length - 1)),
      350,
    );
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    avanzar();
  }

  if (state.status === "success") {
    return (
      <Pantalla>
        <div
          role="status"
          className="flex flex-col items-start gap-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-500"
        >
          <CircleCheck aria-hidden className="size-10 text-bordo" />
          <h1
            ref={graciasRef}
            tabIndex={-1}
            className="font-display text-3xl font-black focus:outline-none md:text-4xl"
          >
            ¡Gracias! Ya recibimos tus datos
          </h1>
          <p className="text-lg text-muted-foreground">
            Te vamos a contactar en las próximas 48 h hábiles.
          </p>
        </div>
      </Pantalla>
    );
  }

  if (!empezo) {
    return (
      <Pantalla>
        <div className="flex flex-col items-start gap-5 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-500">
          {invitadoPor ? (
            <p className="font-bold text-bordo">Te invitó {invitadoPor}</p>
          ) : null}
          <h1 className="font-display text-4xl font-black uppercase leading-[0.95] md:text-5xl">
            No entrenes solo. <br />
            Corré en equipo.
          </h1>
          <p className="text-lg text-muted-foreground">
            {pages.contacto.description}
          </p>
          <div className="flex items-center gap-3">
            <BotonOk onClick={() => setEmpezo(true)}>Empezar</BotonOk>
            <PistaEnter />
          </div>
        </div>
      </Pantalla>
    );
  }

  const numero = actual + 1;
  const completadas = visibles.filter((p) => hechas.has(p.id)).length;
  const progreso = Math.round((completadas / visibles.length) * 100);

  return (
    <Pantalla
      progreso={progreso}
      lateral={
        <Progreso
          visibles={visibles}
          actual={actual}
          hechas={hechas}
          irA={irA}
        />
      }
    >
      <p className="mb-4 text-sm font-medium text-muted-foreground lg:hidden">
        {pregunta.seccion} · {numero} de {visibles.length}
      </p>
      <form
        ref={formRef}
        action={formAction}
        onSubmit={handleSubmit}
        noValidate
      >
        {/* Campo trampa para bots: oculto para personas y lectores de pantalla. */}
        <div
          aria-hidden="true"
          className="absolute -left-[9999px] h-px w-px overflow-hidden"
        >
          <label htmlFor={TRAMPA}>Empresa</label>
          <input
            id={TRAMPA}
            name={TRAMPA}
            type="text"
            tabIndex={-1}
            autoComplete="off"
          />
        </div>
        {codigo ? <input type="hidden" name="codigo" value={codigo} /> : null}

        {state.status === "error" ? (
          <p
            role="alert"
            className="mb-6 rounded-xl bg-[#FADBD6] px-4 py-3 text-sm font-medium text-[#861A10]"
          >
            {state.message}
          </p>
        ) : null}

        {visibles.map((p, i) => (
          <fieldset
            key={p.id}
            data-pregunta={p.id}
            aria-describedby={p.ayuda ? `${p.id}-ayuda` : undefined}
            className={cn(
              "flex-col gap-6",
              i === actual
                ? "flex motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-300"
                : "hidden",
            )}
          >
            {/* La leyenda va para lectores de pantalla; el título visible se arma aparte para poder darle estilo. */}
            <legend className="sr-only">
              {p.titulo}
              {p.opcional ? " (opcional)" : ""}
            </legend>
            <div aria-hidden="true">
              <span className="flex items-start gap-3 font-display text-2xl font-extrabold leading-tight md:text-3xl">
                <span className="mt-1.5 inline-flex shrink-0 items-center gap-1 font-sans text-sm font-bold text-bordo md:mt-2">
                  {i + 1}
                  <ArrowRight aria-hidden className="size-3.5" />
                </span>
                <span>
                  {p.titulo}
                  {p.opcional ? (
                    <span className="font-sans text-base font-normal text-muted-foreground">
                      {" "}
                      (opcional)
                    </span>
                  ) : null}
                </span>
              </span>
            </div>
            {p.ayuda ? (
              <p
                id={`${p.id}-ayuda`}
                className="-mt-3 pl-8 text-muted-foreground md:pl-9"
              >
                {p.ayuda}
              </p>
            ) : null}

            <div className="flex flex-col gap-6 pl-8 md:pl-9">
              <Campos
                pregunta={p}
                errores={errores}
                setModalidad={setModalidad}
                setApto={setApto}
                archivoApto={
                  <ArchivoApto
                    archivo={archivoApto}
                    onCambio={setArchivoApto}
                    onError={setErrorArchivo}
                    procesando={preparandoArchivo}
                    setProcesando={setPreparandoArchivo}
                    invalido={Boolean(errores.apto_archivo)}
                  />
                }
                marcas={marcas}
                setMarcas={setMarcas}
                siguienteMarca={siguienteMarca}
                conPuntero={conPuntero}
                elegido={elegido}
              />
              {p.campos.map((c) =>
                errores[c] ? (
                  <p
                    key={c}
                    id={`${c}-error`}
                    role="alert"
                    className="w-fit rounded-lg bg-[#FADBD6] px-3 py-1.5 text-sm font-medium text-[#861A10]"
                  >
                    {errores[c]}
                  </p>
                ) : null,
              )}
              <div className="flex items-center gap-3">
                <BotonOk type="submit" disabled={pending}>
                  {pending ? (
                    <>
                      <Loader2 aria-hidden className="size-4 animate-spin" />
                      Enviando…
                    </>
                  ) : ultima ? (
                    "Enviar"
                  ) : (
                    <>
                      OK <Check aria-hidden className="size-4" />
                    </>
                  )}
                </BotonOk>
                {p.id === "lesiones" || p.id === "final" ? null : (
                  <PistaEnter />
                )}
              </div>
            </div>
          </fieldset>
        ))}

        <nav
          aria-label="Preguntas"
          className="fixed bottom-5 right-5 flex overflow-hidden rounded-xl bg-bordo text-white"
        >
          <button
            type="button"
            onClick={volver}
            disabled={actual === 0 || pending}
            aria-label="Pregunta anterior"
            className="inline-flex size-10 items-center justify-center hover:bg-bordo-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white disabled:opacity-40"
          >
            <ChevronUp aria-hidden className="size-5" />
          </button>
          <span aria-hidden className="w-px bg-white/25" />
          <button
            type="button"
            onClick={avanzar}
            disabled={ultima || pending}
            aria-label="Pregunta siguiente"
            className="inline-flex size-10 items-center justify-center hover:bg-bordo-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white disabled:opacity-40"
          >
            <ChevronDown aria-hidden className="size-5" />
          </button>
        </nav>
        <p className="sr-only" aria-live="polite">
          Pregunta {numero} de {visibles.length}
        </p>
      </form>
    </Pantalla>
  );
}

/** Pantalla completa: barra de progreso arriba, logo y la pregunta al centro. */
function Pantalla({
  progreso,
  lateral,
  children,
}: {
  progreso?: number;
  /** El progreso por secciones: se ve a la izquierda en pantallas grandes. */
  lateral?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-svh">
      {lateral ? (
        <aside className="sticky top-0 hidden h-svh w-72 shrink-0 flex-col gap-6 overflow-y-auto border-r border-line bg-white/60 px-8 py-6 lg:flex">
          <Logo width={92} priority />
          {lateral}
        </aside>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="h-1 bg-line" aria-hidden="true">
          {progreso !== undefined ? (
            <div
              className="h-full bg-bordo transition-[width] duration-300"
              style={{ width: `${progreso}%` }}
            />
          ) : null}
        </div>
        <header className={cn("px-6 py-5 md:px-10", lateral && "lg:hidden")}>
          <Logo width={92} priority={!lateral} />
        </header>
        <main className="flex flex-1 items-center px-6 pb-24 pt-4 md:px-10">
          <div className="mx-auto w-full max-w-xl">{children}</div>
        </main>
      </div>
    </div>
  );
}

const SECCIONES: Seccion[] = [
  "Sobre vos",
  "Cómo corrés",
  "Tu entrenamiento",
  "Salud",
  "Para terminar",
];

/** Lista de preguntas por sección: cuáles están hechas, cuál es la actual y cuántas faltan. */
function Progreso({
  visibles,
  actual,
  hechas,
  irA,
}: {
  visibles: Pregunta[];
  actual: number;
  hechas: Set<string>;
  irA: (i: number) => void;
}) {
  const primeraPendiente = visibles.findIndex((p) => !hechas.has(p.id));
  const hasta =
    primeraPendiente === -1 ? visibles.length - 1 : primeraPendiente;
  const obligatoriasFaltan = visibles.filter(
    (p) => !p.opcional && !hechas.has(p.id),
  ).length;

  return (
    <nav aria-label="Progreso del formulario" className="flex flex-col gap-4">
      <p className="text-xs text-muted-foreground">
        {obligatoriasFaltan === 0
          ? "Ya completaste todo lo obligatorio."
          : `Te ${obligatoriasFaltan === 1 ? "falta 1 obligatoria" : `faltan ${obligatoriasFaltan} obligatorias`}.`}
      </p>

      {SECCIONES.map((seccion) => {
        const preguntas = visibles
          .map((p, i) => ({ p, i }))
          .filter(({ p }) => p.seccion === seccion);
        if (preguntas.length === 0) return null;
        const seccionHecha = preguntas.every(({ p }) => hechas.has(p.id));
        return (
          <div key={seccion} className="flex flex-col gap-1">
            <p className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {seccion}
              {seccionHecha ? (
                <Check aria-label="completa" className="size-3.5 text-bordo" />
              ) : null}
            </p>
            <ul className="flex flex-col gap-0.5">
              {preguntas.map(({ p, i }) => {
                const hecha = hechas.has(p.id);
                const esActual = i === actual;
                const puedeIr = i <= hasta && !esActual;
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => irA(i)}
                      disabled={!puedeIr}
                      aria-current={esActual ? "step" : undefined}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg px-2 py-1 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        esActual && "bg-pink font-bold text-bordo",
                        !esActual && hecha && "text-ink hover:bg-pink/60",
                        !esActual && !hecha && "text-muted-foreground",
                        puedeIr && !hecha && "hover:bg-pink/60",
                        !puedeIr && !esActual && "cursor-default",
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "size-2 shrink-0 rounded-full transition-colors",
                          hecha
                            ? "bg-bordo"
                            : esActual
                              ? "bg-bordo/50"
                              : "bg-line",
                        )}
                      />
                      <span className="flex-1">{p.corto}</span>
                      {p.opcional ? (
                        <span className="text-[11px] font-normal text-muted-foreground">
                          opcional
                        </span>
                      ) : null}
                      <span className="sr-only">
                        {hecha
                          ? "(respondida)"
                          : esActual
                            ? "(actual)"
                            : "(falta)"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function BotonOk({
  children,
  type = "button",
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  type?: "button" | "submit";
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-11 items-center gap-2 rounded-xl bg-bordo px-5 text-base font-bold text-white transition-colors hover:bg-bordo-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-60"
    >
      {children}
    </button>
  );
}

function PistaEnter() {
  return (
    <span className="hidden text-xs text-muted-foreground md:inline">
      o tocá <span className="font-bold">Enter ↵</span>
    </span>
  );
}

type CamposProps = {
  pregunta: Pregunta;
  errores: SumateErrores;
  setModalidad: (m: string) => void;
  setApto: (a: string) => void;
  /** El selector de la copia del apto (vive en el formulario para no perder el archivo). */
  archivoApto: React.ReactNode;
  marcas: number[];
  setMarcas: React.Dispatch<React.SetStateAction<number[]>>;
  siguienteMarca: React.RefObject<number>;
  conPuntero: React.RefObject<boolean>;
  elegido: () => void;
};

/** Los campos de cada pregunta. */
function Campos({
  pregunta,
  errores,
  setModalidad,
  setApto,
  archivoApto,
  marcas,
  setMarcas,
  siguienteMarca,
  conPuntero,
  elegido,
}: CamposProps) {
  const err = (c: SumateCampo) => ({
    "aria-invalid": errores[c] ? true : undefined,
    "aria-describedby": errores[c] ? `${c}-error` : undefined,
  });
  const opciones = (
    name: SumateCampo,
    valores: [string, string][],
    tipo: "radio" | "checkbox" = "radio",
    alElegir?: (v: string) => void,
  ) => (
    <Opciones
      name={name}
      tipo={tipo}
      valores={valores}
      conPuntero={conPuntero}
      onElegir={(v) => {
        alElegir?.(v);
        if (tipo === "radio" && pregunta.eleccion) elegido();
      }}
      {...err(name)}
    />
  );

  switch (pregunta.id) {
    case "nombre":
      return (
        <div className="grid gap-6 sm:grid-cols-2">
          <Etiquetado id="nombre" label="Nombre">
            <input
              id="nombre"
              name="nombre"
              autoComplete="given-name"
              maxLength={60}
              placeholder="Nombre"
              className={inputClass}
              {...err("nombre")}
            />
          </Etiquetado>
          <Etiquetado id="apellido" label="Apellido">
            <input
              id="apellido"
              name="apellido"
              autoComplete="family-name"
              maxLength={60}
              placeholder="Apellido"
              className={inputClass}
              {...err("apellido")}
            />
          </Etiquetado>
        </div>
      );
    case "nacimiento":
      return (
        <Etiquetado id="fecha_nacimiento" label="Fecha de nacimiento" oculto>
          <input
            id="fecha_nacimiento"
            name="fecha_nacimiento"
            type="date"
            autoComplete="bday"
            className={inputClass}
            {...err("fecha_nacimiento")}
          />
        </Etiquetado>
      );
    case "whatsapp":
      return (
        <Etiquetado id="whatsapp" label="WhatsApp" oculto>
          <input
            id="whatsapp"
            name="whatsapp"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="11 1234-5678"
            maxLength={30}
            className={inputClass}
            {...err("whatsapp")}
          />
        </Etiquetado>
      );
    case "email":
      return (
        <Etiquetado id="email" label="Email" oculto>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            placeholder="nombre@mail.com"
            className={inputClass}
            {...err("email")}
          />
        </Etiquetado>
      );
    case "experiencia":
      return opciones(
        "experiencia",
        EXPERIENCIAS.map((e) => [e, e]),
      );
    case "marcas":
      return (
        <div className="flex flex-col gap-4">
          {marcas.map((key, i) => (
            <div key={key} className="flex items-end gap-3">
              <label htmlFor={`marca-distancia-${key}`} className="sr-only">
                Distancia de la marca {i + 1}
              </label>
              <select
                id={`marca-distancia-${key}`}
                name="marca_distancia"
                defaultValue=""
                className={cn(inputClass, "w-32 shrink-0 text-lg md:text-xl")}
                {...err("mejores_marcas")}
              >
                <option value="">Distancia</option>
                {DISTANCIAS_MARCA.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <label htmlFor={`marca-tiempo-${key}`} className="sr-only">
                Tiempo de la marca {i + 1}
              </label>
              <input
                id={`marca-tiempo-${key}`}
                name="marca_tiempo"
                inputMode="numeric"
                autoComplete="off"
                placeholder="Tiempo"
                maxLength={8}
                onChange={alEscribirTiempo}
                className={cn(inputClass, "min-w-0 flex-1 text-lg md:text-xl")}
              />
              {marcas.length > 1 ? (
                <button
                  type="button"
                  onClick={() => setMarcas((m) => m.filter((k) => k !== key))}
                  aria-label={`Sacar la marca ${i + 1}`}
                  className="mb-1 inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-pink hover:text-bordo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X aria-hidden className="size-4" />
                </button>
              ) : null}
            </div>
          ))}
          {marcas.length < MAX_MARCAS ? (
            <button
              type="button"
              onClick={() => setMarcas((m) => [...m, siguienteMarca.current++])}
              className="inline-flex w-fit items-center gap-1.5 font-bold text-bordo hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus aria-hidden className="size-4" />
              Sumar otra marca
            </button>
          ) : null}
        </div>
      );
    case "registro":
      return (
        <>
          {opciones("registro", Object.entries(REGISTROS), "checkbox")}
          <Etiquetado id="registro_detalle" label="¿Con qué reloj o app?">
            <input
              id="registro_detalle"
              name="registro_detalle"
              maxLength={120}
              placeholder="Por ejemplo, Garmin o Strava"
              className={inputClass}
              {...err("registro_detalle")}
            />
          </Etiquetado>
        </>
      );
    case "modalidad":
      return opciones(
        "modalidad",
        Object.entries(MODALIDADES_FORM),
        "radio",
        setModalidad,
      );
    case "objetivo":
      return (
        <>
          <Etiquetado id="objetivo" label="Objetivo" oculto>
            <input
              id="objetivo"
              name="objetivo"
              maxLength={120}
              placeholder="Escribí tu objetivo"
              className={inputClass}
              {...err("objetivo")}
            />
          </Etiquetado>
          <Etiquetado
            id="fecha_objetivo"
            label="Fecha de la carrera (opcional)"
          >
            <input
              id="fecha_objetivo"
              name="fecha_objetivo"
              type="date"
              className={cn(inputClass, "text-lg md:text-xl")}
              {...err("fecha_objetivo")}
            />
          </Etiquetado>
        </>
      );
    case "veces":
      return opciones(
        "veces_por_semana",
        VECES_POR_SEMANA.map((n) => [
          String(n),
          n === 6 ? "6 o más" : String(n),
        ]),
      );
    case "lugar":
      return (
        <>
          {opciones("lugar_tipo", Object.entries(LUGARES), "checkbox")}
          <Etiquetado id="lugar" label="¿Cuál? El nombre del lugar o el barrio">
            <input
              id="lugar"
              name="lugar"
              maxLength={120}
              placeholder="Escribí el lugar"
              className={inputClass}
              {...err("lugar")}
            />
          </Etiquetado>
          <div className="flex flex-col gap-3">
            <p className="font-medium" id="lugar_medido-label">
              ¿El recorrido está medido o marcado?
            </p>
            {opciones("lugar_medido", Object.entries(LUGAR_MEDIDO))}
          </div>
        </>
      );
    case "apto":
      return opciones("apto_medico", Object.entries(APTO_FORM), "radio", setApto);
    case "apto_archivo":
      return archivoApto;
    case "lesiones":
      return (
        <Etiquetado id="lesiones" label="Lesiones" oculto>
          <textarea
            id="lesiones"
            name="lesiones"
            rows={3}
            maxLength={1000}
            placeholder="Escribí acá"
            className={cn(inputClass, "resize-none")}
            {...err("lesiones")}
          />
        </Etiquetado>
      );
    case "final":
      return (
        <>
          <Etiquetado id="mensaje" label="Mensaje (opcional)" oculto>
            <textarea
              id="mensaje"
              name="mensaje"
              rows={3}
              maxLength={1000}
              placeholder="Escribí acá (opcional)"
              className={cn(inputClass, "resize-none")}
              {...err("mensaje")}
            />
          </Etiquetado>
          <label
            htmlFor="acepta"
            className="flex cursor-pointer items-start gap-3 text-lg"
          >
            <input
              id="acepta"
              name="acepta"
              type="checkbox"
              className="mt-1 size-5 shrink-0 cursor-pointer accent-bordo"
              {...err("acepta")}
            />
            <span>
              Acepto los{" "}
              <Link
                href="/terminos"
                target="_blank"
                className="text-bordo underline underline-offset-2"
              >
                Términos y condiciones
              </Link>{" "}
              y la{" "}
              <Link
                href="/privacidad"
                target="_blank"
                className="text-bordo underline underline-offset-2"
              >
                Política de privacidad
              </Link>
              .
            </span>
          </label>
        </>
      );
    default:
      return null;
  }
}

function Etiquetado({
  id,
  label,
  oculto,
  children,
}: {
  id: string;
  label: string;
  oculto?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className={
          oculto ? "sr-only" : "text-sm font-medium text-muted-foreground"
        }
      >
        {label}
      </label>
      {children}
    </div>
  );
}

type OpcionesProps = {
  name: SumateCampo;
  tipo: "radio" | "checkbox";
  valores: [string, string][];
  conPuntero: React.RefObject<boolean>;
  onElegir: (valor: string) => void;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

/** Opciones con letra (A, B, C…), una debajo de la otra, como en Typeform. */
function Opciones({
  name,
  tipo,
  valores,
  conPuntero,
  onElegir,
  ...aria
}: OpcionesProps) {
  return (
    <div className="flex max-w-sm flex-col gap-2" role="presentation">
      {valores.map(([valor, label], i) => (
        <label
          key={valor}
          className="cursor-pointer"
          onPointerDown={() => {
            conPuntero.current = true;
          }}
        >
          <input
            type={tipo}
            name={name}
            value={valor}
            onChange={() => onElegir(valor)}
            className="peer sr-only"
            {...(i === 0 ? aria : {})}
          />
          <span className="flex min-h-12 items-center gap-3 rounded-xl border-[1.5px] border-bordo/25 bg-white px-3 py-2 text-lg transition-colors hover:border-bordo/60 peer-checked:border-bordo peer-checked:bg-pink peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2">
            <span
              aria-hidden
              className="inline-flex size-6 shrink-0 items-center justify-center rounded-md border border-bordo/40 bg-cream text-xs font-bold text-bordo"
            >
              {LETRAS[i]}
            </span>
            <span className="flex-1">{label}</span>
            <Check
              aria-hidden
              className="size-5 shrink-0 text-bordo opacity-0 transition-opacity [.peer:checked~span_&]:opacity-100"
            />
          </span>
        </label>
      ))}
    </div>
  );
}
