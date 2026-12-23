import "server-only";
import { modalidadTexto, vecesTexto, type Modalidad } from "@/lib/alumnos";
import { whatsappLink } from "@/lib/leads/whatsapp";
import { createAdminClient } from "@/lib/supabase/admin";
import { absoluteUrl } from "@/lib/site-url";
import { button, escapeHtml, layout, MUTED } from "./lead-emails";
import { getResend } from "./resend";

type Interesado = {
  id: string;
  nombre: string;
  apellido: string;
  whatsapp: string;
  modalidad: Modalidad | null;
  objetivo: string;
  veces_por_semana: number | null;
  /** Nombre del profe del link, o null si llegó por el link general. */
  vinoPor: string | null;
  /** Id del profe que lo recibe asignado, para avisarle. */
  profeId: string | null;
};

/**
 * Aviso de un interesado nuevo a los admin y al profe del link. No lleva datos de salud:
 * esos se ven solo en el panel. Nunca lanza: solo loguea los errores.
 */
export async function avisarInteresadoNuevo(i: Interesado) {
  const resend = getResend();
  const admin = createAdminClient();
  if (!resend || !admin) return;

  const { data: profes, error } = await admin.from("profes").select("id, email, es_admin, activo");
  if (error) {
    console.error("[email] No se pudieron leer los profes para avisar:", error.message);
    return;
  }
  const destinos = [
    ...new Set(
      (profes ?? [])
        .filter((p) => p.activo && p.email && (p.es_admin || p.id === i.profeId))
        .map((p) => p.email as string),
    ),
  ];
  if (destinos.length === 0) return;

  const nombre = `${i.nombre} ${i.apellido}`;
  const vino = i.vinoPor ? `Link de ${i.vinoPor}` : "Link general";
  const filas: [string, string][] = [
    ["Nombre", nombre],
    ["WhatsApp", i.whatsapp],
    ["Quiere", modalidadTexto(i.modalidad)],
    ["Objetivo", i.objetivo],
    ["Veces por semana", vecesTexto(i.veces_por_semana) ?? "—"],
    ["Vino por", vino],
  ];
  const tabla = filas
    .map(
      ([label, valor]) =>
        `<tr><td style="padding:8px 12px 8px 0;color:${MUTED};vertical-align:top;white-space:nowrap">${label}</td><td style="padding:8px 0;font-weight:bold">${escapeHtml(valor)}</td></tr>`,
    )
    .join("");
  const ficha = absoluteUrl(`/panel/alumnos/${i.id}`);
  const html = layout(`
<h1 style="margin:0 0 16px;font-size:22px">Nuevo interesado</h1>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin-bottom:24px">${tabla}</table>
${button(ficha, "Ver en el panel")}
<p style="margin:16px 0 0;font-size:13px"><a href="${whatsappLink(i.whatsapp)}" style="color:${MUTED}">Escribirle por WhatsApp</a></p>`);
  const text = `Nuevo interesado\n\n${filas.map(([l, v]) => `${l}: ${v}`).join("\n")}\n\nVer en el panel: ${ficha}`;

  const result = await resend.client.emails
    .send({ from: resend.from, to: destinos, subject: `Nuevo interesado — ${nombre} — ${vino}`, html, text })
    .catch((e: unknown) => ({ data: null, error: e }));
  if (result.error) console.error("[email] Falló el aviso de interesado nuevo:", result.error);
}
