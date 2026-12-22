import { PanelContentSkeleton } from "@/components/panel/panel-skeleton";

// Pantalla de carga de esta sección. Next la usa como <Suspense> alrededor de la página, así al
// navegar dentro del panel el cambio se ve al instante mientras llegan los datos de la sesión.
export default function Loading() {
  return <PanelContentSkeleton />;
}
