// /mi-plan va sin el menú ni el pie del sitio: es la página personal del alumno.
export default function MiPlanLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-svh bg-cream text-ink">{children}</div>;
}
