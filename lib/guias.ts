// Texto de las guías: formato simple para que cualquiera lo pueda escribir.
//   "## Título"      → subtítulo
//   "- texto"        → viñeta
//   "**negrita**"    → negrita
//   línea en blanco  → nuevo párrafo
// Lo usan la página del alumno, el panel y el PDF.

export type Trozo = { texto: string; negrita: boolean };
export type Bloque =
  | { tipo: "titulo"; trozos: Trozo[] }
  | { tipo: "parrafo"; trozos: Trozo[] }
  | { tipo: "lista"; items: Trozo[][] };

export function leerGuia(contenido: string): Bloque[] {
  const bloques: Bloque[] = [];
  let parrafo: string[] = [];

  const cerrarParrafo = () => {
    if (parrafo.length) bloques.push({ tipo: "parrafo", trozos: trozos(parrafo.join(" ")) });
    parrafo = [];
  };

  for (const cruda of contenido.replace(/\r\n/g, "\n").split("\n")) {
    const linea = cruda.trim();
    if (!linea) {
      cerrarParrafo();
    } else if (linea.startsWith("## ")) {
      cerrarParrafo();
      bloques.push({ tipo: "titulo", trozos: trozos(linea.slice(3)) });
    } else if (linea.startsWith("- ")) {
      cerrarParrafo();
      const ultimo = bloques.at(-1);
      const item = trozos(linea.slice(2));
      if (ultimo?.tipo === "lista") ultimo.items.push(item);
      else bloques.push({ tipo: "lista", items: [item] });
    } else {
      parrafo.push(linea);
    }
  }
  cerrarParrafo();
  return bloques;
}

function trozos(texto: string): Trozo[] {
  return texto
    .split(/(\*\*[^*]+\*\*)/)
    .filter(Boolean)
    .map((t) => (t.startsWith("**") && t.endsWith("**") ? { texto: t.slice(2, -2), negrita: true } : { texto: t, negrita: false }));
}

/** Primeras palabras de la guía, para mostrar un adelanto. */
export function resumenGuia(contenido: string, max = 140) {
  const plano = contenido.replace(/\*\*/g, "").replace(/^(## |- )/gm, "").replace(/\s+/g, " ").trim();
  return plano.length > max ? `${plano.slice(0, max).trimEnd()}…` : plano;
}

export type Guia = { id: string; titulo: string; contenido: string };
