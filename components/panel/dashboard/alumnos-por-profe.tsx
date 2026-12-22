import { PanelCard } from "../panel-card";

type Profe = { id: string; nombre: string; alumnos: number };

/** Solo admin: cuántos alumnos actuales tiene cada profe, para repartir mejor. */
export function AlumnosPorProfe({ profes }: { profes: Profe[] }) {
  const ordenados = [...profes].sort((a, b) => b.alumnos - a.alumnos || a.nombre.localeCompare(b.nombre, "es"));
  const max = Math.max(1, ...ordenados.map((p) => p.alumnos));
  return (
    <PanelCard title="Alumnos por profe">
      {ordenados.length === 0 ? (
        <p className="text-muted-foreground">Todavía no hay profes activos.</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {ordenados.map((p) => (
            <li key={p.id} className="grid grid-cols-[minmax(0,9rem)_1fr_2rem] items-center gap-3">
              <span className="truncate">{p.nombre}</span>
              <span aria-hidden="true" className="h-2 overflow-hidden rounded bg-pink">
                <span className="block h-full rounded bg-bordo" style={{ width: `${(p.alumnos / max) * 100}%` }} />
              </span>
              <span className="text-right font-bold">
                {p.alumnos}
                <span className="sr-only"> {p.alumnos === 1 ? "alumno" : "alumnos"}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </PanelCard>
  );
}
