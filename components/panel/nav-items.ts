import { CalendarDays, LayoutDashboard, UserRoundCog, Users, Wallet, type LucideIcon } from "lucide-react";

export type PanelNavItem = { label: string; href: string; icon: LucideIcon };

export const panelNav: PanelNavItem[] = [
  { label: "Dashboard", href: "/panel", icon: LayoutDashboard },
  { label: "Alumnos", href: "/panel/alumnos", icon: Users },
  { label: "Pagos", href: "/panel/pagos", icon: Wallet },
  { label: "Eventos", href: "/panel/eventos", icon: CalendarDays },
  { label: "Equipo", href: "/panel/equipo", icon: UserRoundCog },
];

export const isPanelNavActive = (pathname: string, href: string) =>
  href === "/panel" ? pathname === "/panel" : pathname === href || pathname.startsWith(`${href}/`);
