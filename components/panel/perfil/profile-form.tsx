"use client";

import { useActionState } from "react";
import { updateProfile, type ProfileFormState } from "@/app/panel/perfil/actions";
import { FormError } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormSuccess, PanelCard } from "../panel-card";

const initialState: ProfileFormState = { status: "idle" };

export function ProfileForm({ nombre, apellido }: { nombre: string | null; apellido: string | null }) {
  const [state, action, pending] = useActionState(updateProfile, initialState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <PanelCard title="Tus datos" titleId="perfil-datos">
      <form action={action} aria-labelledby="perfil-datos" className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="nombre" label="Nombre" defaultValue={nombre} autoComplete="given-name" error={fieldErrors?.nombre} />
          <Field
            id="apellido"
            label="Apellido"
            defaultValue={apellido}
            autoComplete="family-name"
            error={fieldErrors?.apellido}
          />
        </div>
        {state.status === "error" && !fieldErrors ? <FormError>{state.message}</FormError> : null}
        {state.status === "success" ? <FormSuccess>Guardamos tus datos.</FormSuccess> : null}
        <Button type="submit" size="md" className="self-start" disabled={pending}>
          {pending ? "Guardando…" : "Guardar cambios"}
        </Button>
      </form>
    </PanelCard>
  );
}

type FieldProps = {
  id: string;
  label: string;
  defaultValue: string | null;
  autoComplete: string;
  error?: string;
};

function Field({ id, label, defaultValue, autoComplete, error }: FieldProps) {
  const errorId = `${id}-error`;
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        className="h-10 text-sm"
        id={id}
        name={id}
        required
        maxLength={60}
        autoComplete={autoComplete}
        defaultValue={defaultValue ?? ""}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      {error ? (
        <p id={errorId} className="text-sm font-medium text-[#861A10]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
