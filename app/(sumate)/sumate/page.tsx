import type { Metadata } from "next";
import { pages } from "@/content/pages";
import { pageMetadata } from "@/lib/metadata";
import { SumateForm } from "./sumate-form";

// No se indexa: es un link para compartir, y para buscadores ya está /contacto.
export const metadata: Metadata = {
  ...pageMetadata({ title: "Sumate", description: pages.contacto.description, path: "/sumate" }),
  robots: { index: false, follow: false },
};

/** Link general: quien llega acá no queda asignado a ningún profe. Lo asigna el admin. */
export default function Page() {
  return <SumateForm codigo={null} invitadoPor={null} />;
}
