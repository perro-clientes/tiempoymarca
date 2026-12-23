import { z } from "zod";
import { EXPERIENCIAS } from "./alumnos";
import { camposCorredor, leerCamposCorredor, textoOpcional } from "./alumnos-campos";
import { normalizeArgentineMobile } from "./leads/whatsapp";

// Formulario público de /sumate. Se usa igual en el cliente y en el servidor.

const hoy = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
const fechaValida = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

export const sumateSchema = z
  .object({
    nombre: z.string().trim().min(1, "Completá tu nombre.").max(60, "Usá hasta 60 caracteres."),
    apellido: z.string().trim().min(1, "Completá tu apellido.").max(60, "Usá hasta 60 caracteres."),
    fecha_nacimiento: z
      .string()
      .trim()
      .refine(fechaValida, "Completá tu fecha de nacimiento.")
      .refine((v) => v >= "1920-01-01" && v < hoy(), "Revisá la fecha de nacimiento."),
    whatsapp: z
      .string()
      .trim()
      .min(1, "Completá tu WhatsApp.")
      .max(30, "Revisá el número.")
      .refine((v) => normalizeArgentineMobile(v).length === 10, {
        message: "Escribí el número con código de área, por ejemplo 11 1234-5678.",
      }),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254, "Revisá el email.")
      .refine((v) => v === "" || z.email().safeParse(v).success, "Revisá el email.")
      .transform((v) => v || null),
    experiencia: z.enum(EXPERIENCIAS, "Elegí tu experiencia."),
    mejores_marcas: camposCorredor.mejores_marcas,
    registro: camposCorredor.registro,
    registro_detalle: camposCorredor.registro_detalle,
    modalidad: z.enum(["presencial", "distancia", "no_se"], "Elegí cómo querés entrenar."),
    objetivo: z.string().trim().min(1, "Contanos tu objetivo.").max(120, "Usá hasta 120 caracteres."),
    fecha_objetivo: z
      .string()
      .trim()
      .refine((v) => v === "" || fechaValida(v), "Revisá la fecha.")
      .transform((v) => v || null),
    veces_por_semana: camposCorredor.veces_por_semana.refine((v) => v !== null, "Elegí cuántas veces por semana."),
    lugar_tipo: camposCorredor.lugar_tipo,
    lugar: camposCorredor.lugar,
    lugar_medido: camposCorredor.lugar_medido,
    // Dato de salud: es opcional (Ley 25.326, art. 7: nadie puede ser obligado a dar datos sensibles).
    apto_medico: camposCorredor.apto_medico,
    lesiones: textoOpcional(1000, "Este campo"),
    mensaje: textoOpcional(1000, "Este campo"),
    acepta: z.literal(true, { message: "Para enviar tenés que aceptar los Términos y la Política de privacidad." }),
  })
  // Dónde entrena solo importa a distancia: en presencial entrena en la pista con el grupo.
  .transform((d) => (d.modalidad === "distancia" ? d : { ...d, lugar_tipo: [], lugar: null, lugar_medido: null }));

export type SumateCampo =
  | "nombre"
  | "apellido"
  | "fecha_nacimiento"
  | "whatsapp"
  | "email"
  | "experiencia"
  | "mejores_marcas"
  | "registro"
  | "registro_detalle"
  | "modalidad"
  | "objetivo"
  | "fecha_objetivo"
  | "veces_por_semana"
  | "lugar_tipo"
  | "lugar"
  | "lugar_medido"
  | "apto_medico"
  | "apto_archivo"
  | "lesiones"
  | "mensaje"
  | "acepta";

export type SumateErrores = Partial<Record<SumateCampo, string>>;

export function leerSumate(formData: FormData) {
  const s = (k: string) => String(formData.get(k) ?? "");
  return {
    nombre: s("nombre"),
    apellido: s("apellido"),
    fecha_nacimiento: s("fecha_nacimiento"),
    whatsapp: s("whatsapp"),
    email: s("email"),
    experiencia: s("experiencia"),
    modalidad: s("modalidad"),
    objetivo: s("objetivo"),
    fecha_objetivo: s("fecha_objetivo"),
    lesiones: s("lesiones"),
    mensaje: s("mensaje"),
    acepta: formData.get("acepta") === "on",
    ...leerCamposCorredor(formData),
  };
}

export function erroresDe(error: z.ZodError): SumateErrores {
  const errores: SumateErrores = {};
  for (const issue of error.issues) {
    const campo = issue.path[0] as SumateCampo | undefined;
    if (campo && !errores[campo]) errores[campo] = issue.message;
  }
  return errores;
}

/** Nombre del campo trampa para bots. Las personas no lo ven ni lo completan. */
export const TRAMPA = "empresa";
