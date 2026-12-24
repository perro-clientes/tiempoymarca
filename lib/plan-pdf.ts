import "server-only";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { leerGuia, type Guia, type Trozo } from "@/lib/guias";
import type { MiPlan } from "@/lib/mi-plan-data";
import { diaTexto, finDelPlan, kmSemana, kmTexto, marcarCambios, rangoSemana, sesionAnterior } from "@/lib/planes";

// El plan en PDF, para tenerlo en el celular sin señal. A4, con los colores de la marca.

const A4: [number, number] = [595.28, 841.89];
const MARGEN = 44;
const ANCHO = A4[0] - MARGEN * 2;

const BORDO = rgb(0x86 / 255, 0x1f / 255, 0x52 / 255);
const TINTA = rgb(0x2a / 255, 0x14 / 255, 0x24 / 255);
const GRIS = rgb(0.42, 0.36, 0.4);
const AZUL = rgb(0x1f / 255, 0x4e / 255, 0x8c / 255);
const ROSA = rgb(0xf6 / 255, 0xdc / 255, 0xe7 / 255);
const CREMA = rgb(0xfb / 255, 0xf6 / 255, 0xf3 / 255);
const LINEA = rgb(0.9, 0.86, 0.88);

type Run = { texto: string; font: PDFFont; color?: ReturnType<typeof rgb>; fondo?: ReturnType<typeof rgb> };

export async function planEnPdf({ alumno, plan, guias }: MiPlan & { plan: NonNullable<MiPlan["plan"]> }) {
  const doc = await PDFDocument.create();
  doc.setTitle(`${plan.nombre} - ${alumno.nombre}`);
  doc.setAuthor("Tiempo & Marca");
  doc.setCreator("Tiempo & Marca");
  const normal = await doc.embedFont(StandardFonts.Helvetica);
  const negrita = await doc.embedFont(StandardFonts.HelveticaBold);

  let page: PDFPage = doc.addPage(A4);
  let y = A4[1] - MARGEN;

  const nuevaPagina = () => {
    page = doc.addPage(A4);
    y = A4[1] - MARGEN;
  };
  const lugar = (alto: number) => {
    if (y - alto < MARGEN + 16) nuevaPagina();
  };

  /** Escribe texto con estilos mezclados, cortando líneas por palabra. Devuelve la altura usada. */
  function escribir(runs: Run[], { size = 10.5, x = MARGEN, ancho = ANCHO, interlineado = 1.4 } = {}) {
    const alto = size * interlineado;
    const palabras: (Run & { ancho: number })[] = [];
    for (const r of runs) {
      for (const parte of limpiar(r.texto, r.font).split(/(\s+)/)) {
        if (!parte) continue;
        const texto = /^\s+$/.test(parte) ? " " : parte;
        palabras.push({ ...r, texto, ancho: r.font.widthOfTextAtSize(texto, size) });
      }
    }
    let cx = x;
    lugar(alto);
    for (const p of palabras) {
      if (p.texto === " " && cx === x) continue;
      if (cx + p.ancho > x + ancho && cx > x) {
        y -= alto;
        lugar(alto);
        cx = x;
        if (p.texto === " ") continue;
      }
      if (p.fondo && p.texto !== " ") {
        page.drawRectangle({ x: cx - 1, y: y - size * 0.28, width: p.ancho + 2, height: size * 1.25, color: p.fondo });
      }
      page.drawText(p.texto, { x: cx, y, size, font: p.font, color: p.color ?? TINTA });
      cx += p.ancho;
    }
    y -= alto;
  }

  const fin = finDelPlan(plan.desde, plan.semanas.length);
  const fecha = (f: string) => rangoSemana(f, 0).split(" al ")[0];

  // Encabezado
  escribir([{ texto: "TIEMPO & MARCA", font: negrita, color: BORDO }], { size: 10 });
  y -= 4;
  escribir([{ texto: plan.nombre, font: negrita }], { size: 20, interlineado: 1.2 });
  escribir([{ texto: `${alumno.nombre} · ${fecha(plan.desde)} al ${fecha(fin)}`, font: normal, color: GRIS }], { size: 11 });
  y -= 10;

  plan.semanas.forEach((semana, i) => {
    const km = kmSemana(semana);
    lugar(60);
    y -= 6;
    page.drawRectangle({ x: MARGEN, y: y - 7, width: ANCHO, height: 24, color: BORDO });
    page.drawText(limpiar(`Semana ${i + 1}`, negrita), { x: MARGEN + 10, y: y, size: 12, font: negrita, color: rgb(1, 1, 1) });
    const derecha = limpiar(`${rangoSemana(plan.desde, i)}${km ? ` · ${kmTexto(km)}` : ""}`, normal);
    page.drawText(derecha, { x: MARGEN + ANCHO - 10 - normal.widthOfTextAtSize(derecha, 10), y: y + 1, size: 10, font: normal, color: rgb(1, 1, 1) });
    y -= 30;
    if (semana.nota) {
      escribir([{ texto: semana.nota, font: normal, color: GRIS }], { size: 10 });
      y -= 2;
    }

    semana.sesiones.forEach((s, j) => {
      lugar(48);
      const titulo: Run[] = [{ texto: diaTexto(plan.dias_modo, s.dia), font: negrita }];
      if (s.tipo) titulo.push({ texto: ` · ${s.tipo}`, font: negrita, color: BORDO });
      if (s.km) titulo.push({ texto: `   ${kmTexto(s.km)}`, font: normal, color: GRIS });
      escribir(titulo, { size: 11 });
      const anterior = sesionAnterior(plan.semanas, i, j);
      escribir(
        marcarCambios(s.trabajo, anterior?.trabajo).map((t) => ({ texto: t.texto, font: normal, fondo: t.cambio ? ROSA : undefined })),
        { x: MARGEN + 8, ancho: ANCHO - 8 },
      );
      if (s.indicacion) escribir([{ texto: s.indicacion, font: negrita, color: AZUL }], { x: MARGEN + 8, ancho: ANCHO - 8, size: 10 });
      const guia = guias.find((g) => g.id === s.guia_id);
      if (guia) escribir([{ texto: `Ver la guía "${guia.titulo}" al final.`, font: normal, color: GRIS }], { x: MARGEN + 8, ancho: ANCHO - 8, size: 9 });
      y -= 6;
      page.drawLine({ start: { x: MARGEN, y: y + 4 }, end: { x: MARGEN + ANCHO, y: y + 4 }, thickness: 0.5, color: LINEA });
      y -= 4;
    });
    y -= 6;
  });

  if (plan.semanas.length > 1) {
    escribir([{ texto: "En rosa, lo que cambia respecto a la semana anterior.", font: normal, color: GRIS }], { size: 9 });
  }

  // Guías
  if (guias.length) {
    nuevaPagina();
    escribir([{ texto: "Guías", font: negrita }], { size: 18, interlineado: 1.3 });
    y -= 4;
    for (const g of guias) escribirGuia(g);
  }

  function escribirGuia(g: Guia) {
    lugar(60);
    y -= 4;
    page.drawRectangle({ x: MARGEN, y: y - 7, width: ANCHO, height: 22, color: CREMA });
    page.drawText(limpiar(g.titulo, negrita), { x: MARGEN + 8, y: y, size: 12, font: negrita, color: BORDO });
    y -= 26;
    const runs = (trozos: Trozo[], base = normal) => trozos.map((t) => ({ texto: t.texto, font: t.negrita ? negrita : base }));
    for (const b of leerGuia(g.contenido)) {
      if (b.tipo === "titulo") {
        y -= 3;
        escribir(runs(b.trozos, negrita), { size: 11 });
      } else if (b.tipo === "parrafo") {
        escribir(runs(b.trozos), { size: 10 });
        y -= 3;
      } else {
        for (const item of b.items) {
          lugar(14);
          page.drawText("•", { x: MARGEN + 4, y, size: 10, font: normal, color: BORDO });
          escribir(runs(item), { size: 10, x: MARGEN + 16, ancho: ANCHO - 16 });
        }
        y -= 3;
      }
    }
    y -= 8;
  }

  // Pie con número de página
  const paginas = doc.getPages();
  paginas.forEach((p, k) => {
    const texto = `Tiempo & Marca · ${plan.nombre} · ${k + 1}/${paginas.length}`;
    const t = limpiar(texto, normal);
    p.drawText(t, { x: A4[0] / 2 - normal.widthOfTextAtSize(t, 8) / 2, y: 22, size: 8, font: normal, color: GRIS });
  });

  return doc.save();
}

/** Las fuentes del PDF no tienen todos los caracteres (emojis, por ejemplo): los que faltan se sacan. */
function limpiar(texto: string, font: PDFFont) {
  let salida = "";
  for (const ch of texto.replace(/\t/g, " ")) {
    try {
      font.encodeText(ch);
      salida += ch;
    } catch {
      // Carácter que la fuente no puede dibujar.
    }
  }
  return salida;
}
