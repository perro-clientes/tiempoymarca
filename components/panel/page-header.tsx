type PageHeaderProps = {
  title: string;
  description?: React.ReactNode;
  /** Botones a la derecha del título. */
  actions?: React.ReactNode;
};

/** Título de cada pantalla del panel. */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="font-display text-[2rem] font-black leading-none tracking-[-0.01em] text-ink">{title}</h1>
        {description ? <p className="mt-1.5 text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
