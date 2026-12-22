import Link from "next/link";
import { Logo } from "@/components/site/logo";

type AuthShellProps = {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
};

/** Marco común de las pantallas de acceso: logo, tarjeta y un pie con un link. */
export function AuthShell({ title, description, children, footer }: AuthShellProps) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-7 bg-cream px-5 py-10 text-sm">
      <Link
        href="/"
        className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <Logo width={112} priority />
      </Link>
      <div className="w-full max-w-[380px] rounded-2xl border border-line bg-white p-6 shadow-[0_2px_0_rgba(43,15,31,0.04)] sm:p-8">
        <h1 className="font-display text-[1.625rem] font-black leading-none tracking-[-0.01em] text-ink">{title}</h1>
        {description ? <div className="mt-2 text-muted-foreground">{description}</div> : null}
        <div className="mt-6">{children}</div>
      </div>
      {footer ? <div className="text-center text-muted-foreground">{footer}</div> : null}
    </main>
  );
}

/** Mensaje de error de un formulario, anunciado a lectores de pantalla. */
export function FormError({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-lg bg-[#FADBD6] px-3 py-2.5 text-sm font-medium text-[#861A10]">
      {children}
    </p>
  );
}
