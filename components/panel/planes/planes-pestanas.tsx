import Link from "next/link";
import { cn } from "@/lib/utils";

/** Plantillas | Historial | Guías, debajo del título de la sección Planes. */
export function PlanesPestanas({ activa }: { activa: "plantillas" | "historial" | "guias" }) {
  const pestanas = [
    { key: "plantillas", label: "Plantillas", href: "/panel/planes" },
    { key: "historial", label: "Historial", href: "/panel/planes/historial" },
    { key: "guias", label: "Guías", href: "/panel/planes/guias" },
  ] as const;
  return (
    <nav aria-label="Secciones de planes" className="-mt-2 flex gap-5 border-b border-line">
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
