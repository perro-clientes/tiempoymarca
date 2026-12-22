import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { UpdatePasswordForm } from "@/components/update-password-form";

export const metadata: Metadata = { title: "Contraseña nueva" };

export default function Page() {
  return (
    <AuthShell title="Contraseña nueva" description="Elegí la contraseña que vas a usar para entrar al panel.">
      <UpdatePasswordForm />
    </AuthShell>
  );
}
