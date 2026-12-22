"use client";

import { useState } from "react";
import { FormError } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authErrorMessage } from "@/lib/auth/errors";
import { createClient } from "@/lib/supabase/client";
import { FormSuccess, PanelCard } from "../panel-card";

const MIN_LENGTH = 8;

export function PasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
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
      setSaved(true);
      setPassword("");
      setConfirm("");
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <PanelCard title="Contraseña" titleId="perfil-contrasena">
      <form onSubmit={handleSubmit} aria-labelledby="perfil-contrasena" className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="contrasena-nueva">Contraseña nueva</Label>
            <Input
              id="contrasena-nueva"
              className="h-10 text-sm"
              type="password"
              autoComplete="new-password"
              minLength={MIN_LENGTH}
              required
              aria-describedby="contrasena-hint"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="contrasena-repetida">Repetila</Label>
            <Input
              id="contrasena-repetida"
              className="h-10 text-sm"
              type="password"
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
        </div>
        <p id="contrasena-hint" className="-mt-2 text-sm text-muted-foreground">
          Al menos {MIN_LENGTH} caracteres.
        </p>
        {error ? <FormError>{error}</FormError> : null}
        {saved ? <FormSuccess>Cambiamos tu contraseña.</FormSuccess> : null}
        <Button type="submit" variant="outline" size="md" className="self-start" disabled={isLoading}>
          {isLoading ? "Guardando…" : "Cambiar contraseña"}
        </Button>
      </form>
    </PanelCard>
  );
}
