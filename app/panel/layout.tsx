import type { Metadata } from "next";
import { Suspense } from "react";
import { MobileNav } from "@/components/panel/mobile-nav";
import { NotificationsButton } from "@/components/panel/notifications-button";
import { PanelSidebar } from "@/components/panel/panel-sidebar";
import { PanelContentSkeleton, UserMenuSkeleton } from "@/components/panel/panel-skeleton";
import { UserMenu } from "@/components/panel/user-menu";
import { getCurrentProfe } from "@/lib/auth/profe";

export const metadata: Metadata = {
  title: { default: "Panel", template: "%s | Panel de Tiempo & Marca" },
  robots: { index: false, follow: false },
};

// El marco (menú lateral y barra) sale al instante. Lo que depende de la sesión
// espera detrás de un <Suspense>, y el contenido solo se muestra si es un profe activo.
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh bg-cream text-sm text-ink">
      <PanelSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-line bg-white">
          <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
            <MobileNav />
            <div className="ml-auto flex items-center gap-2">
              <NotificationsButton />
              <Suspense fallback={<UserMenuSkeleton />}>
                <CurrentUserMenu />
              </Suspense>
            </div>
          </div>
        </header>
        <main className="w-full max-w-[1120px] flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <Suspense fallback={<PanelContentSkeleton />}>
            <OnlyProfes>{children}</OnlyProfes>
          </Suspense>
        </main>
      </div>
    </div>
  );
}

async function CurrentUserMenu() {
  const profe = await getCurrentProfe();
  return (
    <UserMenu
      nombre={profe.nombre}
      apellido={profe.apellido}
      email={profe.email}
      esAdmin={profe.esAdmin}
      avatarUrl={profe.avatarUrl}
    />
  );
}

async function OnlyProfes({ children }: { children: React.ReactNode }) {
  await getCurrentProfe();
  return <div className="flex flex-col gap-6">{children}</div>;
}
