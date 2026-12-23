import Link from "next/link";
import { CopiarLink } from "@/components/panel/copiar-link";
import { absoluteUrl } from "@/lib/site-url";
import { PanelCard } from "../panel-card";

/** El link de cada profe para sumar alumnos. Quien lo llena queda asignado a este profe. */
export function LinkSumate({ codigo }: { codigo: string | null }) {
  const url = codigo ? absoluteUrl(`/sumate/${codigo}`) : null;
  return (
    <PanelCard title="Tu link para sumar alumnos">
      {url ? (
        <>
          <p className="text-muted-foreground">
            Quien llena el formulario de este link te llega como interesado, ya asignado a vos.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-lg bg-cream px-3 py-2.5 text-sm">{url.replace(/^https?:\/\//, "")}</code>
            <CopiarLink url={url} />
          </div>
          <Link href="/panel/alumnos/interesados" className="w-fit font-bold text-bordo hover:underline">
            Ver mis interesados
          </Link>
        </>
      ) : (
        <p className="text-muted-foreground">Completá tu nombre arriba y guardalo para tener tu link.</p>
      )}
    </PanelCard>
  );
}
