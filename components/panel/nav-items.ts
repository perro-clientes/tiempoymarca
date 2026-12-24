import { CalendarDays, ClipboardList, LayoutDashboard, UserRoundCog, Users, Wallet, type LucideIcon } from "lucide-react";

export type PanelNavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Se ve en el menú pero todavía no se puede abrir. */
  disabled?: boolean;
};

export const panelNav: PanelNavItem[] = [
  { label: "Dashboard", href: "/panel", icon: LayoutDashboard },
  { label: "Equipo", href: "/panel/equipo", icon: UserRoundCog },
  { label: "Alumnos", href: "/panel/alumnos", icon: Users },
  { label: "Planes", href: "/panel/planes", icon: ClipboardList },
  { label: "Pagos", href: "/panel/pagos", icon: Wallet, disabled: true },
  { label: "Eventos", href: "/panel/eventos", icon: CalendarDays, disabled: true },
];

export const isPanelNavActive = (pathname: string, href: string) =>
  href === "/panel" ? pathname === "/panel" : pathname === href || pathname.startsWith(`${href}/`);
