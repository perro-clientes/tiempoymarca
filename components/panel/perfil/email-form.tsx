"use client";

import { useState } from "react";
import { FormError } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authErrorMessage } from "@/lib/auth/errors";
import { createClient } from "@/lib/supabase/client";
import { FormSuccess, PanelCard } from "../panel-card";

/** Cambio de email: Supabase manda un link a la dirección nueva y el cambio se hace al confirmarlo. */
export function EmailForm({ currentEmail }: { currentEmail: string }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSentTo(null);
    const next = email.trim().toLowerCase();
    if (next === currentEmail.toLowerCase()) {
      setError("Ese ya es tu email.");
      return;
    }
    setIsLoading(true);
    try {
      const { error } = await createClient().auth.updateUser({ email: next });
      if (error) throw error;
      setSentTo(next);
      setEmail("");
    } catch (err) {
      setError(/already.*registered|already been registered|email.*exists/i.test(String((err as Error)?.message))
        ? "Ese email ya lo usa otra cuenta."
        : authErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <PanelCard title="Email" titleId="perfil-email">
      <form onSubmit={handleSubmit} aria-labelledby="perfil-email" className="flex flex-col gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="email-actual">Email actual</Label>
          <Input
            id="email-actual"
            className="h-10 border-line bg-cream text-sm text-muted-foreground"
            value={currentEmail}
            readOnly
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="email-nuevo">Email nuevo</Label>
          <Input
            id="email-nuevo"
            className="h-10 text-sm"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            aria-describedby="email-nuevo-hint"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <p id="email-nuevo-hint" className="text-sm text-muted-foreground">
            Te mandamos un link al email nuevo. El cambio se hace cuando lo confirmás.
          </p>
        </div>
        {error ? <FormError>{error}</FormError> : null}
        {sentTo ? <FormSuccess>Te mandamos el link a {sentTo}. Abrilo para confirmar el cambio.</FormSuccess> : null}
        <Button type="submit" variant="outline" size="md" className="self-start" disabled={isLoading}>
          {isLoading ? "Enviando…" : "Cambiar email"}
        </Button>
      </form>
    </PanelCard>
  );
}
