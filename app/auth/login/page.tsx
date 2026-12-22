import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Entrar" };

export default function Page() {
  return (
    <AuthShell
      title="Entrar al panel"
      description="Acceso para el equipo de profes."
      footer={<>¿No tenés usuario? Pedíselo al admin del equipo.</>}
    >
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
