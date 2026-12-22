import { PanelCard } from "../panel-card";
import { AvatarForm } from "./avatar-form";

type AccountCardProps = {
  profeId: string;
  nombre: string | null;
  apellido: string | null;
  email: string;
  esAdmin: boolean;
  avatarUrl: string | null;
};

/** Resumen de la cuenta: foto, nombre y rol. El rol no se edita desde acá. */
export function AccountCard({ profeId, nombre, apellido, email, esAdmin, avatarUrl }: AccountCardProps) {
  const fullName = [nombre, apellido].filter(Boolean).join(" ");
  return (
    <PanelCard title="Tu cuenta">
      <AvatarForm profeId={profeId} nombre={nombre} apellido={apellido} email={email} avatarUrl={avatarUrl} />
      <div className="min-w-0 border-t border-line pt-4">
        <p className="truncate font-bold">{fullName || email}</p>
        <span
          className={
            esAdmin
              ? "mt-1 inline-block rounded-full bg-bordo px-2.5 py-0.5 text-xs font-bold text-white"
              : "mt-1 inline-block rounded-full bg-pink px-2.5 py-0.5 text-xs font-bold text-bordo-dark"
          }
        >
          {esAdmin ? "Admin" : "Profe"}
        </span>
      </div>
      <p className="text-muted-foreground">La foto la ve el resto del equipo. El rol lo cambia el admin.</p>
    </PanelCard>
  );
}
