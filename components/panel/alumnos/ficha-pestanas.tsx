import Link from "next/link";
import { cn } from "@/lib/utils";

/** Datos | Plan, debajo del nombre del alumno. */
export function FichaPestanas({ id, activa }: { id: string; activa: "datos" | "plan" }) {
  const pestanas = [
    { key: "datos", label: "Datos", href: `/panel/alumnos/${id}` },
    { key: "plan", label: "Plan", href: `/panel/alumnos/${id}/plan` },
  ] as const;
  return (
    <nav aria-label="Secciones de la ficha" className="flex gap-5 border-b border-line">
      {pestanas.map((p) => (
        <Link
          key={p.key}
          href={p.href}
          aria-current={activa === p.key ? "page" : undefined}
          className={cn(
            "-mb-px border-b-2 pb-2.5 pt-1 font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            activa === p.key ? "border-bordo text-ink" : "border-transparent text-muted-foreground hover:text-ink",
          )}
        >
          {p.label}
        </Link>
      ))}
    </nav>
  );
}
