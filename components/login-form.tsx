"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { FormError } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authErrorMessage } from "@/lib/auth/errors";
import { createClient } from "@/lib/supabase/client";

const notices: Record<string, string> = {
  "sin-acceso": "Tu usuario no tiene acceso al panel. Hablá con el admin del equipo.",
  "contrasena-actualizada": "Listo, ya podés entrar con tu contraseña nueva.",
};

export function LoginForm() {
  const searchParams = useSearchParams();
  const notice = notices[searchParams.get("aviso") ?? ""];
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const { error } = await createClient().auth.signInWithPassword({ email, password });
      if (error) throw error;
      router.replace("/panel");
      router.refresh();
    } catch (err) {
      setError(authErrorMessage(err));
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleLogin} className="flex flex-col gap-4" noValidate={false}>
      {notice && !error ? (
        <p role="status" className="rounded-lg bg-pink px-3 py-2.5 text-sm font-medium text-bordo-dark">
          {notice}
        </p>
      ) : null}
      <div className="grid gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          className="h-10 text-sm"
          id="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="grid gap-1.5">
        <div className="flex items-baseline justify-between gap-4">
          <Label htmlFor="password">Contraseña</Label>
          <Link
            href="/auth/forgot-password"
            className="text-sm font-bold text-bordo underline-offset-4 hover:underline"
          >
            Olvidé mi contraseña
          </Link>
        </div>
        <Input
          className="h-10 text-sm"
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      {error ? <FormError>{error}</FormError> : null}
      <Button type="submit" size="md" className="w-full" disabled={isLoading}>
        {isLoading ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
