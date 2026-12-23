// /sumate va sin el menú ni el pie del sitio: una pregunta por pantalla, sin distracciones.
export default function SumateLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-svh bg-cream text-ink">{children}</div>;
}
