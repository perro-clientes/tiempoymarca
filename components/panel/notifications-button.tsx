"use client";

import { Bell } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** Campanita de la barra. Por ahora no hay notificaciones: muestra el estado vacío. */
export function NotificationsButton() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Notificaciones"
          className="inline-flex size-9 items-center justify-center rounded-full border border-line bg-white text-ink transition-colors hover:bg-pink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-pink"
        >
          <Bell aria-hidden="true" className="size-[18px]" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-72 rounded-xl p-0">
        <DropdownMenuLabel className="px-3 py-2.5 text-sm font-bold">Notificaciones</DropdownMenuLabel>
        <DropdownMenuSeparator className="m-0" />
        <p className="px-3 py-5 text-center text-sm text-muted-foreground">No tenés notificaciones.</p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
