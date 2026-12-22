import type { Metadata } from "next";
import { PageHeader } from "@/components/panel/page-header";
import { PendingSection } from "@/components/panel/pending-section";
import { requireAdmin } from "@/lib/auth/profe";

export const metadata: Metadata = { title: "Profes" };

// Solo el admin entra acá. El layout ya está dentro de un <Suspense>.
export default async function Page() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Profes" />
      <PendingSection />
    </>
  );
}
