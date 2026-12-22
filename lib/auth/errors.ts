/** Traduce los errores de Supabase Auth a mensajes para los profes. */
export function authErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (/invalid login credentials/i.test(message)) return "El email o la contraseña no coinciden.";
  if (/email not confirmed/i.test(message)) return "Tu cuenta todavía no está confirmada. Pedile al admin que la revise.";
  if (/rate limit|too many/i.test(message)) return "Hubo demasiados intentos. Esperá unos minutos y probá de nuevo.";
  if (/should be different/i.test(message)) return "La contraseña nueva tiene que ser distinta de la anterior.";
  if (/password should be at least/i.test(message)) return "La contraseña tiene que tener al menos 8 caracteres.";
  if (/auth session missing|session.*expired|jwt expired/i.test(message))
    return "El link venció. Pedí uno nuevo desde “Olvidé mi contraseña”.";
  if (/fetch|network/i.test(message)) return "No pudimos conectarnos. Revisá tu conexión y probá de nuevo.";
  return "Algo salió mal. Probá de nuevo en unos minutos.";
}

/** Solo acepta rutas internas, para no redirigir a otro sitio. */
export function safeNextPath(next: string | null, fallback = "/panel"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
