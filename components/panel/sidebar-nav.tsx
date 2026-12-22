"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";
import { isPanelNavActive, panelNav } from "./nav-items";

type Props = { onNavigate?: () => void };

/**
 * Las secciones del panel. Se usa en el menú lateral y en el menú del celular.
 * La sección activa sale de la URL. En rutas con partes variables (como la ficha de un alumno)
 * la URL se conoce recién al abrirla, así que va dentro de Suspense: mientras tanto se ve el mismo
 * menú sin ninguna sección marcada.
 */
export function SidebarNav({ onNavigate }: Props) {
  return (
    <Suspense fallback={<NavList pathname={null} onNavigate={onNavigate} />}>
      <NavConRuta onNavigate={onNavigate} />
    </Suspense>
  );
}

function NavConRuta({ onNavigate }: Props) {
  const pathname = usePathname();
  return <NavList pathname={pathname} onNavigate={onNavigate} />;
}

function NavList({ pathname, onNavigate }: Props & { pathname: string | null }) {
  return (
    <nav aria-label="Secciones del panel">
      <ul className="flex flex-col gap-0.5">
        {panelNav.map(({ label, href, icon: Icon, disabled }) => {
          if (disabled) {
            return (
              <li key={href}>
                <span
                  aria-disabled="true"
                  className="flex min-h-10 cursor-not-allowed items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-on-dark opacity-45"
                >
                  <Icon aria-hidden="true" className="size-[18px] shrink-0" />
                  {label}
                  <span className="sr-only"> (todavía no disponible)</span>
                </span>
              </li>
            );
          }
          const active = pathname !== null && isPanelNavActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-10 items-center gap-2.5 rounded-xl px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-strong",
                  active
                    ? "bg-bordo font-bold text-white"
                    : "font-medium text-on-dark hover:bg-aubergine-2 hover:text-white",
                )}
              >
                <Icon aria-hidden="true" className="size-[18px] shrink-0" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
