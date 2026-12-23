import { z } from "zod";
import { APTO_MEDICO, LUGAR_MEDIDO, LUGARES, REGISTROS, TIEMPO_MARCA, type Marca } from "./alumnos";

// Validación de los datos de corredor que comparten el formulario público (/sumate) y el del panel.
// Se usa igual en el cliente y en el servidor.

const claves = <T extends Record<string, string>>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

/** Opcional: "" se guarda como null. */
export const opcionDe = <T extends Record<string, string>>(o: T, mensaje: string) =>
  z.union([z.literal(""), z.enum(claves(o), mensaje)]).transform((v) => (v === "" ? null : v));

export const textoOpcional = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} puede tener hasta ${max} caracteres.`)
    .transform((v) => v || null);

export const camposCorredor = {
  veces_por_semana: z
    .string()
    .trim()
    .refine((v) => v === "" || /^[1-7]$/.test(v), "Elegí cuántas veces por semana.")
    .transform((v) => (v === "" ? null : Number(v))),
  mejores_marcas: z
    .array(z.object({ distancia: z.string().trim().max(20), tiempo: z.string().trim().max(8) }))
    .max(8, "Podés cargar hasta 8 marcas.")
    .transform((marcas) => marcas.filter((m) => m.distancia || m.tiempo))
    .refine((marcas) => marcas.every((m) => m.distancia && m.tiempo), "Completá la distancia y el tiempo de cada marca.")
    .refine(
      (marcas) => marcas.every((m) => TIEMPO_MARCA.test(m.tiempo)),
      "Escribí los tiempos como 24:30 o 1:45:30.",
    ),
  registro: z
    .array(z.enum(claves(REGISTROS)))
    .transform((r) => [...new Set(r)]),
  registro_detalle: textoOpcional(120, "Este campo"),
  // Varias opciones: puede entrenar en la pista y en la calle.
  lugar_tipo: z
    .array(z.enum(claves(LUGARES), "Elegí dónde entrena."))
    .transform((l) => [...new Set(l)]),
  lugar: textoOpcional(120, "El lugar"),
  lugar_medido: opcionDe(LUGAR_MEDIDO, "Elegí una opción."),
  apto_medico: opcionDe(APTO_MEDICO, "Elegí una opción."),
};

/** Las marcas llegan como dos listas paralelas: marca_distancia[] y marca_tiempo[]. */
export function marcasDelFormulario(formData: FormData): Marca[] {
  const distancias = formData.getAll("marca_distancia").map(String);
  const tiempos = formData.getAll("marca_tiempo").map(String);
  return distancias.map((distancia, i) => ({ distancia, tiempo: tiempos[i] ?? "" }));
}

/** Los campos de corredor tal como vienen del formulario, antes de validar. */
export function leerCamposCorredor(formData: FormData) {
  const s = (k: string) => String(formData.get(k) ?? "");
  return {
    veces_por_semana: s("veces_por_semana"),
    mejores_marcas: marcasDelFormulario(formData),
    registro: formData.getAll("registro").map(String),
    registro_detalle: s("registro_detalle"),
    lugar_tipo: formData.getAll("lugar_tipo").map(String),
    lugar: s("lugar"),
    lugar_medido: s("lugar_medido"),
    apto_medico: s("apto_medico"),
  };
}
