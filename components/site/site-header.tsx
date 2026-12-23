"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { CtaLink } from "./cta-link";
import { Logo } from "./logo";
import { Container } from "./section";

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname.startsWith(href);

type Variante = "barra" | "menu";

/** Links del menú. Leen la URL para marcar la página actual. */
function NavLinks({ variante }: { variante: Variante }) {
  return <NavLinksBase variante={variante} pathname={usePathname()} />;
}

function NavLinksBase({ variante, pathname }: { variante: Variante; pathname: string | null }) {
  return siteConfig.nav.map((item) => {
    const active = pathname !== null && isActive(pathname, item.href);
    if (variante === "barra") {
      return (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-md py-2 font-medium transition-colors hover:text-bordo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active ? "font-bold text-bordo" : "text-ink",
            )}
          >
            {item.label}
          </Link>
        </li>
      );
    }
    return (
      <li key={item.href}>
        <SheetClose asChild>
          <Link
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "block rounded-md py-2 font-display text-2xl font-extrabold uppercase",
              active ? "text-bordo" : "text-ink",
            )}
          >
            {item.label}
          </Link>
        </SheetClose>
      </li>
    );
  });
}

// usePathname va dentro de <Suspense>: en las rutas dinámicas (como /sumate/[codigo]) Next lo exige
// para armar la página. Mientras tanto se muestran los mismos links sin marcar el actual.
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-cream/95 backdrop-blur supports-[backdrop-filter]:bg-cream/85">
      <Container className="flex h-[74px] items-center justify-between gap-6">
        <Link
          href="/"
          className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Logo width={112} priority />
        </Link>

        <nav aria-label="Principal" className="hidden md:block">
          <ul className="flex items-center gap-8">
            <Suspense fallback={<NavLinksBase variante="barra" pathname={null} />}>
              <NavLinks variante="barra" />
            </Suspense>
          </ul>
        </nav>

        <CtaLink href={siteConfig.trialCta.href} size="default" className="hidden md:inline-flex">
          {siteConfig.trialCta.label}
        </CtaLink>

        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden" aria-label="Abrir menú">
              <Menu aria-hidden className="!size-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="flex flex-col gap-8 bg-cream">
            <SheetTitle className="sr-only">Menú</SheetTitle>
            <nav aria-label="Principal" className="mt-10">
              <ul className="flex flex-col gap-2">
                <Suspense fallback={<NavLinksBase variante="menu" pathname={null} />}>
                  <NavLinks variante="menu" />
                </Suspense>
              </ul>
            </nav>
            <SheetClose asChild>
              <CtaLink href={siteConfig.trialCta.href}>{siteConfig.trialCta.label}</CtaLink>
            </SheetClose>
          </SheetContent>
        </Sheet>
      </Container>
    </header>
  );
}
