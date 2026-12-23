import Link from "next/link";
import { cn } from "@/lib/utils";

type Props = {
  activos: number;
  distancia: number;
  enPausa: number;
  nuevosDelMes: number;
  /** Solo para el admin: alumnos actuales sin ningún profe. */
  sinProfe: number | null;
  /** Llegaron por el link y nadie les escribió todavía. */
  interesadosNuevos: number;
};

/** Los números de arriba del dashboard. */
export function Numeros({ activos, distancia, enPausa, nuevosDelMes, sinProfe, interesadosNuevos }: Props) {
  const presencial = activos - distancia;
  return (
    <section aria-label="Resumen de alumnos" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      <Numero
        label="Alumnos activos"
        valor={activos}
        detalle={`${distancia} a distancia · ${presencial} ${presencial === 1 ? "presencial" : "presenciales"}`}
        href="/panel/alumnos"
      />
      <Numero
        label="Interesados nuevos"
        valor={interesadosNuevos}
        detalle={interesadosNuevos > 0 ? "Esperan que les escriban" : undefined}
        href="/panel/alumnos/interesados"
      />
      <Numero label="En pausa" valor={enPausa} />
      <Numero label="Nuevos este mes" valor={nuevosDelMes} />
      {sinProfe !== null ? <Numero label="Sin profe" valor={sinProfe} alerta={sinProfe > 0} /> : null}
    </section>
  );
}

type NumeroProps = { label: string; valor: number; detalle?: string; href?: string; alerta?: boolean };

function Numero({ label, valor, detalle, href, alerta }: NumeroProps) {
  const contenido = (
    <>
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={cn("font-display text-3xl font-black leading-none", alerta ? "text-[#861A10]" : "text-ink")}>
        {valor}
      </span>
      {detalle ? <span className="text-xs text-muted-foreground">{detalle}</span> : null}
    </>
  );
  const clase = cn(
    "flex flex-col gap-1.5 rounded-2xl border bg-white p-4",
    alerta ? "border-[#E5B8A6]" : "border-line",
  );
  return href ? (
    <Link
      href={href}
      className={cn(clase, "transition-colors hover:border-bordo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring")}
    >
      {contenido}
    </Link>
  ) : (
    <div className={clase}>{contenido}</div>
  );
}
