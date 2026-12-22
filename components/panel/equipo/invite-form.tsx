"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { inviteProfe, type InviteFormState } from "@/app/panel/equipo/actions";
import { FormError } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormSuccess, PanelCard } from "../panel-card";

/** Formulario de la pantalla "Sumar profe". Después de mandar, deja sumar otro o volver al equipo. */
export function InviteForm() {
  // Cambia con "Sumar otro", así el formulario arranca vacío.
  const [formKey, setFormKey] = useState(0);
  return <InviteFormInner key={formKey} onAnother={() => setFormKey((k) => k + 1)} />;
}

const initialState: InviteFormState = { status: "idle" };

function InviteFormInner({ onAnother }: { onAnother: () => void }) {
  const [state, action, pending] = useActionState(inviteProfe, initialState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  if (state.status === "success") {
    return (
      <PanelCard title="Invitación enviada">
        <FormSuccess>Le mandamos la invitación a {state.email}.</FormSuccess>
        <p className="text-muted-foreground">Aparece en el equipo como pendiente hasta que elija su contraseña.</p>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="md">
            <Link href="/panel/equipo">Volver a Equipo</Link>
          </Button>
          <Button type="button" size="md" variant="outline" onClick={onAnother}>
            Sumar otro
          </Button>
        </div>
      </PanelCard>
    );
  }

  return (
    <PanelCard title="Datos del profe" titleId="sumar-profe-datos">
      <form action={action} aria-labelledby="sumar-profe-datos" className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="nombre" label="Nombre" autoComplete="off" maxLength={60} error={fieldErrors?.nombre} />
          <Field id="apellido" label="Apellido" autoComplete="off" maxLength={60} error={fieldErrors?.apellido} />
        </div>
        <Field id="email" label="Email" type="email" autoComplete="off" error={fieldErrors?.email} />
        <div className="flex items-start gap-2.5">
          <Checkbox id="esAdmin" name="esAdmin" className="mt-0.5 border-[#9C8590]" />
          <div className="grid gap-0.5">
            <Label htmlFor="esAdmin">Hacerlo admin</Label>
            <p className="text-xs text-muted-foreground">Va a poder sumar profes, cambiar roles y dar de baja.</p>
          </div>
        </div>
        {state.status === "error" && !fieldErrors ? <FormError>{state.message}</FormError> : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="md" disabled={pending}>
            {pending ? "Mandando…" : "Mandar invitación"}
          </Button>
          <Button asChild size="md" variant="outline">
            <Link href="/panel/equipo">Cancelar</Link>
          </Button>
        </div>
      </form>
    </PanelCard>
  );
}

type FieldProps = {
  id: string;
  label: string;
  type?: string;
  autoComplete: string;
  maxLength?: number;
  error?: string;
};

function Field({ id, label, type = "text", autoComplete, maxLength, error }: FieldProps) {
  const errorId = `${id}-error`;
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        className="h-10 text-sm"
        id={id}
        name={id}
        type={type}
        required
        maxLength={maxLength}
        autoComplete={autoComplete}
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
