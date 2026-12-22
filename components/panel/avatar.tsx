import Image from "next/image";
import { cn } from "@/lib/utils";
import { initials } from "./initials";

type AvatarProps = {
  nombre: string | null;
  apellido: string | null;
  email: string;
  avatarUrl: string | null;
  /** Lado en px. */
  size: number;
  className?: string;
};

/** Foto del profe, o sus iniciales si no subió ninguna. Es decorativa: el nombre siempre está al lado. */
export function Avatar({ nombre, apellido, email, avatarUrl, size, className }: AvatarProps) {
  const style = { width: size, height: size };
  if (avatarUrl) {
    return (
      <Image
        src={avatarUrl}
        alt=""
        width={size}
        height={size}
        // Ya llega achicada a 256 px desde el navegador: no hace falta optimizarla.
        unoptimized
        className={cn("shrink-0 rounded-full bg-pink object-cover", className)}
        style={style}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ ...style, fontSize: Math.max(11, Math.round(size * 0.36)) }}
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full bg-pink font-bold text-bordo", className)}
    >
      {initials(nombre, apellido, email)}
    </span>
  );
}
