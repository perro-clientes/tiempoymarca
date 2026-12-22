/** Lo que se ve mientras se confirma la sesión. */
export function PanelContentSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando" className="flex flex-col gap-5">
      <div className="h-8 w-52 animate-pulse rounded-xl bg-line" />
      <div className="h-52 animate-pulse rounded-2xl bg-line/60" />
    </div>
  );
}

export function UserMenuSkeleton() {
  return <div aria-hidden="true" className="h-9 w-9 animate-pulse rounded-full bg-line sm:w-32" />;
}
