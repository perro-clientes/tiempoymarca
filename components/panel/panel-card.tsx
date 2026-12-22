import { cn } from "@/lib/utils";

type PanelCardProps = {
  title: string;
  /** id del título, para usarlo como nombre accesible de un formulario. */
  titleId?: string;
  children: React.ReactNode;
  className?: string;
};

/** Tarjeta blanca con título, la base de las secciones del panel. */
export function PanelCard({ title, titleId, children, className }: PanelCardProps) {
  return (
    <section className={cn("flex flex-col gap-4 rounded-2xl border border-line bg-white p-5", className)}>
      <h2 id={titleId} className="font-display text-lg font-extrabold leading-tight text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Aviso de que algo salió bien, anunciado a lectores de pantalla. */
export function FormSuccess({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="rounded-lg bg-[#E1F0E8] px-3 py-2.5 text-sm font-medium text-[#1B5238]">
      {children}
    </p>
  );
}
