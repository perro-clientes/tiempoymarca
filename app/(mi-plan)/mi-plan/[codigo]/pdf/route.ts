import { leerMiPlan } from "@/lib/mi-plan-data";
import { planEnPdf } from "@/lib/plan-pdf";

/** /mi-plan/<codigo>/pdf: el plan vigente del alumno para descargar. */
export async function GET(_request: Request, ctx: RouteContext<"/mi-plan/[codigo]/pdf">) {
  const { codigo } = await ctx.params;
  const datos = await leerMiPlan(codigo);
  if (!datos?.plan || !datos.plan.semanas.length) {
    return new Response("No encontramos un plan para este link.", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  const bytes = await planEnPdf({ ...datos, plan: datos.plan });
  const archivo = `${datos.plan.nombre}-${datos.alumno.nombre}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();

  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="plan-${archivo || "tiempo-y-marca"}.pdf"`,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex",
    },
  });
}
