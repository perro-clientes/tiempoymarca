"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, LogOut, ShieldCheck, User, Wrench } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createClient } from "@/lib/supabase/client";

type UserMenuProps = {
  nombre: string | null;
  apellido: string | null;
  email: string;
  esAdmin: boolean;
};

const initials = (nombre: string | null, apellido: string | null, email: string) => {
  const fromName = [nombre, apellido].filter(Boolean).map((part) => part!.trim()[0]).join("");
  return (fromName || email[0] || "?").toUpperCase();
};

const itemClass = "min-h-9 cursor-pointer gap-2.5 rounded-lg px-2.5 text-sm [&_svg]:size-4";

/** Menú del profe en la barra: perfil, herramientas, profes (solo admin) y cerrar sesión. */
export function UserMenu({ nombre, apellido, email, esAdmin }: UserMenuProps) {
  const router = useRouter();
  const fullName = [nombre, apellido].filter(Boolean).join(" ");

  const signOut = async () => {
    await createClient().auth.signOut();
    router.replace("/auth/login");
    router.refresh();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Menú de ${fullName || email}`}
          className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-white py-0.5 pl-0.5 pr-2.5 text-sm font-bold text-ink transition-colors hover:bg-pink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-pink"
        >
          <span
            aria-hidden="true"
            className="inline-flex size-8 items-center justify-center rounded-full bg-pink text-xs font-bold text-bordo"
          >
            {initials(nombre, apellido, email)}
          </span>
          <span className="hidden max-w-[12rem] truncate sm:inline">{nombre || email}</span>
          <ChevronDown aria-hidden="true" className="size-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-60 rounded-xl p-1.5">
        <DropdownMenuLabel className="px-2.5 pb-2.5 pt-1.5 font-normal">
          {fullName ? <span className="block font-bold">{fullName}</span> : null}
          <span className="block truncate text-xs text-muted-foreground">{email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className={itemClass}>
          <Link href="/panel/perfil">
            <User aria-hidden="true" />
            Perfil
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={itemClass}>
          <Link href="/panel/herramientas">
            <Wrench aria-hidden="true" />
            Herramientas
          </Link>
        </DropdownMenuItem>
        {esAdmin ? (
          <DropdownMenuItem asChild className={itemClass}>
            <Link href="/panel/profes">
              <ShieldCheck aria-hidden="true" />
              Profes
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={signOut} className={itemClass}>
          <LogOut aria-hidden="true" />
          Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
