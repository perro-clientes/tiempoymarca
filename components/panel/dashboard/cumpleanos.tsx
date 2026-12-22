import Link from "next/link";
import { PanelCard } from "../panel-card";

type Alumno = { id: string; nombre: string; apellido: string; fecha_nacimiento: string | null };

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** Cumpleaños del mes en curso. `hoy` llega como "2026-12-23" (fecha de Argentina). */
export function Cumpleanos({ alumnos, hoy }: { alumnos: Alumno[]; hoy: string }) {
  const [, mesHoy, diaHoy] = hoy.split("-").map(Number);
  const delMes = alumnos
    .filter((a) => a.fecha_nacimiento && Number(a.fecha_nacimiento.slice(5, 7)) === mesHoy)
    .map((a) => ({ ...a, dia: Number(a.fecha_nacimiento!.slice(8, 10)) }))
    .sort((a, b) => a.dia - b.dia || a.nombre.localeCompare(b.nombre, "es"));

  return (
    <PanelCard title={`Cumpleaños de ${MESES[mesHoy - 1]}`}>
      {delMes.length === 0 ? (
        <p className="text-muted-foreground">No hay cumpleaños este mes.</p>
      ) : (
        <ul className="flex flex-col">
          {delMes.map((a) => (
            <li
              key={a.id}
              className={`flex items-center justify-between gap-3 border-t border-line py-2 first:border-t-0 first:pt-0 ${a.dia < diaHoy ? "text-muted-foreground" : ""}`}
            >
              <Link href={`/panel/alumnos/${a.id}`} className="truncate font-medium hover:text-bordo hover:underline">
                {a.nombre} {a.apellido}
              </Link>
              {a.dia === diaHoy ? (
                <span className="rounded-full bg-pink px-2.5 py-0.5 text-xs font-bold text-bordo-dark">Hoy</span>
              ) : (
                <span className="shrink-0 text-xs">
                  {a.dia} {MESES_CORTOS[mesHoy - 1]}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </PanelCard>
  );
}
