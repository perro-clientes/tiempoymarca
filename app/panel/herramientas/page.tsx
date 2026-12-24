import type { Metadata } from "next";
import { PageHeader } from "@/components/panel/page-header";
import { EmailForm } from "@/components/panel/perfil/email-form";
import { PasswordForm } from "@/components/panel/perfil/password-form";
import { getCurrentProfe } from "@/lib/auth/profe";

export const metadata: Metadata = { title: "Herramientas" };

export default async function Page() {
  const profe = await getCurrentProfe();
  return (
    <>
      <PageHeader title="Herramientas" description="Tu email y tu contraseña para entrar al panel." />
      <div className="flex max-w-2xl flex-col gap-4">
        <EmailForm currentEmail={profe.email} />
        <PasswordForm />
      </div>
    </>
  );
}
