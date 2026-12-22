/** Lugar reservado para una sección que todavía no está construida. */
export function PendingSection() {
  return (
    <div className="flex min-h-52 items-center justify-center rounded-2xl border-2 border-dashed border-line bg-white/60 p-8 text-center text-muted-foreground">
      Esta sección todavía no está armada.
    </div>
  );
}
