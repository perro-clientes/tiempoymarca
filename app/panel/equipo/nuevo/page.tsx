import type { Metadata } from "next";
import { BackLink } from "@/components/panel/back-link";
import { InviteForm } from "@/components/panel/equipo/invite-form";
import { PageHeader } from "@/components/panel/page-header";
import { requireAdmin } from "@/lib/auth/profe";

export const metadata: Metadata = { title: "Sumar profe" };

// Solo el admin. Al resto lo manda al dashboard.
export default async function Page() {
  await requireAdmin();
  return (
    <>
      <div className="flex flex-col gap-2">
        <BackLink href="/panel/equipo">Equipo</BackLink>
        <PageHeader title="Sumar profe" description="Le mandamos un email para que elija su contraseña." />
      </div>
      <div className="max-w-xl">
        <InviteForm />
      </div>
    </>
  );
}
