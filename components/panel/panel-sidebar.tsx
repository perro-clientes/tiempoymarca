import Link from "next/link";
import { Logo } from "@/components/site/logo";
import { SidebarNav } from "./sidebar-nav";

/** Menú lateral fijo de la compu. En el celular se reemplaza por MobileNav. */
export function PanelSidebar() {
  return (
    <aside className="sticky top-0 hidden h-svh w-52 shrink-0 flex-col gap-6 bg-aubergine px-3 py-5 lg:flex">
      <Link
        href="/panel"
        className="self-start rounded-md px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-strong"
      >
        <Logo color="white" width={96} priority />
      </Link>
      <SidebarNav />
    </aside>
  );
}
