import Link from "next/link";
import { ChevronLeft } from "lucide-react";

/** Link para volver a la pantalla anterior del panel, arriba del título. */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 self-start rounded-full py-1 pr-2 text-sm font-bold text-bordo transition-colors hover:text-bordo-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ChevronLeft aria-hidden="true" className="size-4" />
      {children}
    </Link>
  );
}
