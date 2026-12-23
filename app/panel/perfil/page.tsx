import type { Metadata } from "next";
import { PageHeader } from "@/components/panel/page-header";
import { AccountCard } from "@/components/panel/perfil/account-card";
import { EmailForm } from "@/components/panel/perfil/email-form";
import { PasswordForm } from "@/components/panel/perfil/password-form";
import { ProfileForm } from "@/components/panel/perfil/profile-form";
import { LinkSumate } from "@/components/panel/perfil/link-sumate";
import { getCurrentProfe } from "@/lib/auth/profe";

export const metadata: Metadata = { title: "Perfil" };

export default async function Page() {
  const profe = await getCurrentProfe();
  return (
    <>
      <PageHeader title="Perfil" description="Tus datos para el resto del equipo." />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <ProfileForm nombre={profe.nombre} apellido={profe.apellido} />
          <LinkSumate codigo={profe.linkCodigo} />
          <EmailForm currentEmail={profe.email} />
          <PasswordForm />
        </div>
        <AccountCard
          profeId={profe.id}
          nombre={profe.nombre}
          apellido={profe.apellido}
          email={profe.email}
          esAdmin={profe.esAdmin}
          avatarUrl={profe.avatarUrl}
        />
      </div>
    </>
  );
}
