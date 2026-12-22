"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormError } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authErrorMessage } from "@/lib/auth/errors";
import { createClient } from "@/lib/supabase/client";

const MIN_LENGTH = 8;

export function UpdatePasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (password.length < MIN_LENGTH) {
      setError(`La contraseña tiene que tener al menos ${MIN_LENGTH} caracteres.`);
      return;
    }
    if (password !== confirm) {
      setError("Las dos contraseñas no coinciden.");
      return;
    }
    setIsLoading(true);
    try {
      const { error } = await createClient().auth.updateUser({ password });
      if (error) throw error;
      router.replace("/panel");
      router.refresh();
    } catch (err) {
      setError(authErrorMessage(err));
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid gap-1.5">
        <Label htmlFor="password">Contraseña nueva</Label>
        <Input
          className="h-10 text-sm"
          id="password"
          type="password"
          autoComplete="new-password"
          minLength={MIN_LENGTH}
          required
          aria-describedby="password-hint"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <p id="password-hint" className="text-sm text-muted-foreground">
          Al menos {MIN_LENGTH} caracteres.
        </p>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="confirm">Repetila</Label>
        <Input
          className="h-10 text-sm"
          id="confirm"
          type="password"
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      </div>
      {error ? <FormError>{error}</FormError> : null}
      <Button type="submit" size="md" className="w-full" disabled={isLoading}>
        {isLoading ? "Guardando…" : "Guardar y entrar"}
      </Button>
    </form>
  );
}
