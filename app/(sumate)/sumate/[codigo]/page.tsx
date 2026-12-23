import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/site/logo";
import { profeDelLink } from "@/lib/sumate-data";
import { SumateForm } from "../sumate-form";

// Cada link de profe es privado para compartir: no se indexa.
export const metadata: Metadata = { title: "Sumate", robots: { index: false, follow: false } };

/**
 * Link de un profe: /sumate/<codigo>. Quien llega acá queda asignado a ese profe.
 * Si el código no existe o el profe no puede recibir alumnos, funciona como el link general
 * (y se guarda igual de qué link vino, si el código es de un profe).
 */
export default function Page({ params }: PageProps<"/sumate/[codigo]">) {
  return (
    <Suspense fallback={<Cargando />}>
      <FormularioDelProfe params={params} />
    </Suspense>
  );
}

async function FormularioDelProfe({ params }: Pick<PageProps<"/sumate/[codigo]">, "params">) {
  const { codigo } = await params;
  const profe = await profeDelLink(codigo);
  return <SumateForm codigo={profe ? codigo.toLowerCase() : null} invitadoPor={profe?.puedeRecibir ? profe.nombre : null} />;
}

function Cargando() {
  return (
    <div className="flex min-h-svh flex-col">
      <div className="h-1 bg-line" />
      <div className="px-6 py-5 md:px-10">
        <Logo width={92} priority />
      </div>
    </div>
  );
}
