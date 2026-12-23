import Link from "next/link";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type Filtros = {
  /** Solo el admin elige: los suyos o todos. */
  ver: "mios" | "todos";
  modalidad: "todas" | "distancia" | "presencial";
  estado: "actuales" | "baja";
  q: string;
};

const DEFAULT: Filtros = { ver: "todos", modalidad: "todas", estado: "actuales", q: "" };

function href(filtros: Filtros, cambio: Partial<Filtros>) {
  const f = { ...filtros, ...cambio };
  const params = new URLSearchParams();
  (Object.keys(DEFAULT) as (keyof Filtros)[]).forEach((k) => {
    if (f[k] && f[k] !== DEFAULT[k]) params.set(k, f[k]);
  });
  const qs = params.toString();
  return qs ? `/panel/alumnos?${qs}` : "/panel/alumnos";
}

type Props = { filtros: Filtros; esAdmin: boolean; cantidades: { mios: number; todos: number } };

/** Filtros de la lista. Son links: la URL guarda lo elegido y se puede compartir o volver atrás. */
export function AlumnosFiltros({ filtros, esAdmin, cantidades }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {esAdmin ? (
        <Segmento
          label="Qué alumnos ver"
          opciones={[
            { label: `Todos (${cantidades.todos})`, href: href(filtros, { ver: "todos" }), activo: filtros.ver === "todos" },
            { label: `Míos (${cantidades.mios})`, href: href(filtros, { ver: "mios" }), activo: filtros.ver === "mios" },
          ]}
        />
      ) : null}
      <Segmento
        label="Modalidad"
        opciones={[
          { label: "Todas", href: href(filtros, { modalidad: "todas" }), activo: filtros.modalidad === "todas" },
          { label: "A distancia", href: href(filtros, { modalidad: "distancia" }), activo: filtros.modalidad === "distancia" },
          { label: "Presencial", href: href(filtros, { modalidad: "presencial" }), activo: filtros.modalidad === "presencial" },
        ]}
      />
      <Segmento
        label="Estado"
        opciones={[
          { label: "Actuales", href: href(filtros, { estado: "actuales" }), activo: filtros.estado === "actuales" },
          { label: "De baja", href: href(filtros, { estado: "baja" }), activo: filtros.estado === "baja" },
        ]}
      />
      <form action="/panel/alumnos" role="search" className="relative min-w-[12rem] flex-1">
        {(["ver", "modalidad", "estado"] as const).map((k) =>
          filtros[k] !== DEFAULT[k] ? <input key={k} type="hidden" name={k} value={filtros[k]} /> : null,
        )}
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          name="q"
          defaultValue={filtros.q}
          placeholder="Buscar por nombre"
          aria-label="Buscar alumno por nombre"
          className="h-10 pl-9 text-sm"
        />
      </form>
    </div>
  );
}

type Opcion = { label: string; href: string; activo: boolean };

export function Segmento({ label, opciones }: { label: string; opciones: Opcion[] }) {
  return (
    <nav aria-label={label} className="inline-flex rounded-full border border-line bg-white p-0.5">
      {opciones.map((o) => (
        <Link
          key={o.label}
          href={o.href}
          aria-current={o.activo ? "page" : undefined}
          scroll={false}
          className={cn(
            "rounded-full px-3 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            o.activo ? "bg-aubergine text-white" : "text-ink hover:bg-pink",
          )}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  );
}
