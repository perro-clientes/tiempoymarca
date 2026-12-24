import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { PlanesPestanas } from "@/components/panel/planes/planes-pestanas";
import { Button } from "@/components/ui/button";
import { getCurrentProfe } from "@/lib/auth/profe";
import { resumenGuia } from "@/lib/guias";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Guías del equipo" };

/** Instructivos que se enganchan a las sesiones de los planes (pasadas, fondos…). */
export default async function Page() {
  const profe = await getCurrentProfe();
  const supabase = await createClient();
  const { data: guias, error } = await supabase
    .from("guias")
    .select("id, titulo, contenido")
    .order("orden")
    .order("titulo");

  return (
    <>
      <PageHeader
        title="Planes"
        description="Los instructivos que ven los alumnos en cada sesión de su plan."
        actions={
          profe.esAdmin ? (
            <Button asChild size="md">
              <Link href="/panel/planes/guias/nueva">
                <Plus aria-hidden="true" />
                Nueva guía
              </Link>
            </Button>
          ) : null
        }
      />
      <PlanesPestanas activa="guias" />
      {error ? (
        <p role="alert" className="rounded-lg bg-[#FADBD6] px-3 py-2.5 text-sm font-medium text-[#861A10]">
          No pudimos cargar las guías. Probá de nuevo en unos minutos.
        </p>
      ) : guias.length === 0 ? (
        <p className="text-muted-foreground">Todavía no hay guías.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {guias.map((g) => (
            <li key={g.id}>
              <Link
                href={`/panel/planes/guias/${g.id}`}
                className="flex h-full flex-col gap-1 rounded-2xl border border-line bg-white p-5 transition-colors hover:border-bordo/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="font-display text-lg font-extrabold text-ink">{g.titulo}</span>
                <span className="text-sm text-muted-foreground">{resumenGuia(g.contenido)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {profe.esAdmin ? null : <p className="text-sm text-muted-foreground">Las guías las edita el admin.</p>}
    </>
  );
}
