"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isPanelNavActive, panelNav } from "./nav-items";

/** Las secciones del panel. Se usa en el menú lateral y en el menú del celular. */
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Secciones del panel">
      <ul className="flex flex-col gap-0.5">
        {panelNav.map(({ label, href, icon: Icon }) => {
          const active = isPanelNavActive(pathname, href);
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
