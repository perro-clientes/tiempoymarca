import { Fragment } from "react";
import { leerGuia, type Trozo } from "@/lib/guias";
import { cn } from "@/lib/utils";

/** Muestra el texto de una guía (ver el formato en lib/guias.ts). */
export function GuiaTexto({ contenido, className }: { contenido: string; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3 text-[15px] leading-relaxed", className)}>
      {leerGuia(contenido).map((b, i) =>
        b.tipo === "titulo" ? (
          <h3 key={i} className="mt-2 font-bold text-ink">
            <Trozos trozos={b.trozos} />
          </h3>
        ) : b.tipo === "lista" ? (
          <ul key={i} className="flex list-disc flex-col gap-1.5 pl-5">
            {b.items.map((item, j) => (
              <li key={j}>
                <Trozos trozos={item} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={i}>
            <Trozos trozos={b.trozos} />
          </p>
        ),
      )}
    </div>
  );
}

function Trozos({ trozos }: { trozos: Trozo[] }) {
  return (
    <>
      {trozos.map((t, i) => (t.negrita ? <strong key={i}>{t.texto}</strong> : <Fragment key={i}>{t.texto}</Fragment>))}
    </>
  );
}
