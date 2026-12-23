"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

type Opcion = { valor: string; label: string; href: string };

/**
 * Filtro desplegable para listas largas (por ejemplo, un profe por opción).
 * Como los Segmento, cada opción lleva a una URL: lo elegido queda en la dirección.
 */
export function FiltroSelect({
  label,
  valor,
  opciones,
  className,
}: {
  /** Nombre del filtro, para lectores de pantalla y como prefijo visible. */
  label: string;
  valor: string;
  opciones: Opcion[];
  className?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Select
      value={valor}
      onValueChange={(v) => {
        const opcion = opciones.find((o) => o.valor === v);
        if (opcion) startTransition(() => router.push(opcion.href, { scroll: false }));
      }}
    >
      <SelectTrigger
        aria-label={label}
        className={cn("h-9 w-auto min-w-[11rem] gap-2 rounded-full border-line bg-white px-3.5 text-xs font-bold", className)}
      >
        <span className="font-normal text-muted-foreground">{label}:</span>
        <SelectValue />
        {pending ? <Loader2 aria-hidden className="size-3.5 animate-spin text-muted-foreground" /> : null}
      </SelectTrigger>
      <SelectContent>
        {opciones.map((o) => (
          <SelectItem key={o.valor} value={o.valor} className="text-sm">
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
