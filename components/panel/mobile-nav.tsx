"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/site/logo";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SidebarNav } from "./sidebar-nav";

/** En el celular: logo y un botón que abre las secciones en un panel lateral. */
export function MobileNav() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-2 lg:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <button
            type="button"
            aria-label="Abrir el menú"
            className="-ml-2 inline-flex size-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-pink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Menu aria-hidden="true" className="size-5" />
          </button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 border-none bg-aubergine px-3 py-5 text-white">
          <SheetTitle className="sr-only">Menú del panel</SheetTitle>
          <div className="flex flex-col gap-6">
            <Link href="/panel" onClick={() => setOpen(false)} className="self-start px-3">
              <Logo color="white" width={96} />
            </Link>
            <SidebarNav onNavigate={() => setOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
      <Link href="/panel" className="rounded-md">
        <Logo width={80} />
      </Link>
    </div>
  );
}
