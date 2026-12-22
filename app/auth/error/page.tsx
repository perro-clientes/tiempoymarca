import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";

export const metadata: Metadata = { title: "El link no funcionó" };

export default function Page() {
  return (
    <AuthShell
      title="El link no funcionó"
      description="Puede que haya vencido o que ya lo hayas usado. Pedí uno nuevo y abrilo desde el mismo dispositivo."
    >
      <div className="flex flex-col gap-3">
        <Link
          href="/auth/forgot-password"
          className="inline-flex h-10 items-center justify-center rounded-full bg-cta px-5 text-sm font-bold text-cta-foreground transition-colors hover:bg-cta-hover"
        >
          Pedir un link nuevo
        </Link>
        <Link
          href="/auth/login"
          className="inline-flex h-10 items-center justify-center rounded-full border-2 border-cta px-5 text-sm font-bold text-cta transition-colors hover:bg-cta hover:text-cta-foreground"
        >
          Volver a entrar
        </Link>
      </div>
    </AuthShell>
  );
}
