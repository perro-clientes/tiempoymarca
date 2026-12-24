import Link from "next/link";
import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = { activa: "alumnos" | "interesados"; cantidades: { alumnos: number; interesados: number } };

/** Alumnos | Interesados, debajo del título de la sección. */
export function AlumnosPestanas({ activa, cantidades }: Props) {
  const pestanas = [
    { key: "alumnos", label: "Alumnos", n: cantidades.alumnos, href: "/panel/alumnos" },
    { key: "interesados", label: "Interesados", n: cantidades.interesados, href: "/panel/alumnos/interesados" },
  ] as const;
  return (
    <nav aria-label="Alumnos e interesados" className="-mt-2 flex gap-5 border-b border-line">
      {pestanas.map((p) => (
        <Link
          key={p.key}
          href={p.href}
          aria-current={activa === p.key ? "page" : undefined}
          className={cn(
            "-mb-px inline-flex items-center gap-1.5 border-b-2 pb-2.5 pt-1 font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            activa === p.key ? "border-bordo text-ink" : "border-transparent text-muted-foreground hover:text-ink",
          )}
        >
          {p.label}
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-xs",
              activa === p.key ? "bg-bordo text-white" : "bg-line text-aubergine",
            )}
          >
            {p.n}
          </span>
        </Link>
      ))}
      <Link
        href="/panel/alumnos/guias"
        className="-mb-px ml-auto inline-flex items-center gap-1.5 border-b-2 border-transparent pb-2.5 pt-1 font-bold text-muted-foreground transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <BookOpen aria-hidden="true" className="size-4" />
        Guías
      </Link>
    </nav>
  );
}
