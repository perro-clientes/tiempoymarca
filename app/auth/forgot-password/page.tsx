import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/forgot-password-form";

export const metadata: Metadata = { title: "Olvidé mi contraseña" };

export default function Page() {
  return (
    <AuthShell
      title="Olvidé mi contraseña"
      description="Escribí tu email y te mandamos un link para elegir una nueva."
      footer={
        <Link href="/auth/login" className="font-bold text-bordo underline-offset-4 hover:underline">
          Volver a entrar
        </Link>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
