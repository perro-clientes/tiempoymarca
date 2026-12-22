/** Iniciales para el avatar: de nombre y apellido, o la primera letra del email. */
export function initials(nombre: string | null, apellido: string | null, email: string) {
  const fromName = [nombre, apellido]
    .map((part) => part?.trim()[0])
    .filter(Boolean)
    .join("");
  return (fromName || email[0] || "?").toUpperCase();
}
