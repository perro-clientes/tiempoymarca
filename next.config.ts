import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  experimental: {
    serverActions: {
      // El formulario de /sumate puede llevar la copia del apto médico (hasta 3,5 MB, ver lib/apto.ts).
      bodySizeLimit: "4mb",
    },
  },
  // El registro está cerrado: las cuentas de staff se crean desde Supabase.
  async redirects() {
    return [
      // /planes se reemplazó por /running-team.
      { source: "/planes", destination: "/running-team", permanent: true },
      { source: "/auth/sign-up", destination: "/auth/login", permanent: false },
      {
        source: "/auth/sign-up-success",
        destination: "/auth/login",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
