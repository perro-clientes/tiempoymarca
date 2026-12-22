import type { Metadata } from "next";
import { PageHeader } from "@/components/panel/page-header";
import { PendingSection } from "@/components/panel/pending-section";

export const metadata: Metadata = { title: "Dashboard" };

export default function Page() {
  return (
    <>
      <PageHeader title="Dashboard" />
      <PendingSection />
    </>
  );
}
