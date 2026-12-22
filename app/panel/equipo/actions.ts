"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { getCurrentProfe } from "@/lib/auth/profe";
import { AVATAR_BUCKET } from "@/lib/avatars";
import { createAdminClient } from "@/lib/supabase/admin";

// Acciones del admin sobre el equipo. Todas comprueban primero que quien las pide sea admin
// y después usan el cliente con la clave secreta. La base además impide quedarse sin admin.

export type InviteFormState =
  | { status: "idle" }
  | { status: "success"; email: string }
  | {
      status: "error";
      message: string;
      fieldErrors?: { nombre?: string; apellido?: string; email?: string };
    };

export type TeamActionResult = { ok: true } | { ok: false; message: string };

const SIN_CLAVE = "Falta configurar la clave secreta de Supabase en el servidor.";
const ERROR_GENERAL = "No pudimos hacer el cambio. Probá de nuevo en unos minutos.";
const SIN_PERMISO = "Solo el admin puede hacer cambios en el equipo.";
const ULTIMO_ADMIN = "Tiene que quedar al menos un admin en el equipo.";

const nameField = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Completá el ${label}.`)
    .max(60, `El ${label} puede tener hasta 60 caracteres.`);

const inviteSchema = z.object({
  nombre: nameField("nombre"),
  apellido: nameField("apellido"),
  email: z.string().trim().toLowerCase().pipe(z.email("Revisá el email.")),
  esAdmin: z.boolean(),
});

type Fallo = { ok: false; error: string };
type AdminCtx = { ok: true; profe: Awaited<ReturnType<typeof getCurrentProfe>>; admin: NonNullable<ReturnType<typeof createAdminClient>> };

/** Admin que hace el pedido, o un mensaje de error para devolver. */
async function adminContext(): Promise<AdminCtx | Fallo> {
  const profe = await getCurrentProfe();
  if (!profe.esAdmin) return { ok: false, error: SIN_PERMISO };
  const admin = createAdminClient();
  if (!admin) return { ok: false, error: SIN_CLAVE };
  return { ok: true, profe, admin };
}

const profeIdSchema = z.uuid();

/** Valida el id y que no sea el propio admin: nadie se cambia el rol ni se da de baja a sí mismo. */
async function targetContext(profeId: string): Promise<(AdminCtx & { profeId: string }) | Fallo> {
  const ctx = await adminContext();
  if (!ctx.ok) return ctx;
  if (!profeIdSchema.safeParse(profeId).success) return { ok: false, error: ERROR_GENERAL };
  if (profeId === ctx.profe.id) return { ok: false, error: "No podés cambiar tu propia cuenta desde acá." };
  return { ...ctx, profeId };
}

function dbErrorMessage(error: { message: string; hint?: string | null }, scope: string) {
  if (error.hint === "ultimo_admin") return ULTIMO_ADMIN;
  console.error(`[equipo] ${scope}:`, error.message);
  return ERROR_GENERAL;
}

export async function inviteProfe(_prev: InviteFormState, formData: FormData): Promise<InviteFormState> {
  const parsed = inviteSchema.safeParse({
    nombre: String(formData.get("nombre") ?? ""),
    apellido: String(formData.get("apellido") ?? ""),
    email: String(formData.get("email") ?? ""),
    esAdmin: formData.get("esAdmin") === "on",
  });
  if (!parsed.success) {
    const errors = z.flattenError(parsed.error).fieldErrors;
    return {
      status: "error",
      message: "Revisá los campos marcados.",
      fieldErrors: { nombre: errors.nombre?.[0], apellido: errors.apellido?.[0], email: errors.email?.[0] },
    };
  }

  const ctx = await adminContext();
  if (!ctx.ok) return { status: "error", message: ctx.error };
  const { nombre, apellido, email, esAdmin } = parsed.data;

  // El email sale con la plantilla de invitación cargada en Supabase. El trigger crea la fila
  // en profes con el nombre y el apellido, y la marca como invitación pendiente.
  const { data, error } = await ctx.admin.auth.admin.inviteUserByEmail(email, { data: { nombre, apellido } });
  if (error || !data.user) {
    if (error?.code === "email_exists") {
      return {
        status: "error",
        message: "Revisá el email.",
        fieldErrors: { email: "Ya hay una cuenta con ese email." },
      };
    }
    console.error("[equipo] No se pudo invitar:", error?.message);
    return { status: "error", message: "No pudimos mandar la invitación. Probá de nuevo en unos minutos." };
  }

  if (esAdmin) {
    const { error: roleError } = await ctx.admin.from("profes").update({ es_admin: true }).eq("id", data.user.id);
    if (roleError) {
      console.error("[equipo] Invitación enviada pero no se pudo hacer admin:", roleError.message);
      refresh();
      return {
        status: "error",
        message: "Mandamos la invitación, pero no pudimos hacerlo admin. Probá desde el menú de su fila.",
      };
    }
  }

  refresh();
  return { status: "success", email };
}

/** Manda de nuevo la invitación a alguien que todavía no la aceptó. */
export async function resendInvite(profeId: string): Promise<TeamActionResult> {
  const ctx = await targetContext(profeId);
  if (!ctx.ok) return { ok: false, message: ctx.error };

  const { data: profe } = await ctx.admin
    .from("profes")
    .select("email, invitacion_pendiente")
    .eq("id", ctx.profeId)
    .maybeSingle();
  if (!profe?.email || !profe.invitacion_pendiente) {
    return { ok: false, message: "Esa persona ya aceptó la invitación." };
  }

  const { error } = await ctx.admin.auth.admin.inviteUserByEmail(profe.email);
  if (error) {
    console.error("[equipo] No se pudo reenviar la invitación:", error.message);
    return { ok: false, message: "No pudimos reenviar la invitación. Probá de nuevo en unos minutos." };
  }
  refresh();
  return { ok: true };
}

/** Borra el usuario invitado. Solo si nunca aceptó: así no se pierde nada de su historial. */
export async function cancelInvite(profeId: string): Promise<TeamActionResult> {
  const ctx = await targetContext(profeId);
  if (!ctx.ok) return { ok: false, message: ctx.error };

  const { data: profe } = await ctx.admin
    .from("profes")
    .select("invitacion_pendiente")
    .eq("id", ctx.profeId)
    .maybeSingle();
  if (!profe?.invitacion_pendiente) {
    return { ok: false, message: "Esa persona ya aceptó la invitación. Si no sigue, dala de baja." };
  }

  const { error } = await ctx.admin.auth.admin.deleteUser(ctx.profeId);
  if (error) {
    console.error("[equipo] No se pudo cancelar la invitación:", error.message);
    return { ok: false, message: ERROR_GENERAL };
  }
  refresh();
  return { ok: true };
}

export async function setAdmin(profeId: string, esAdmin: boolean): Promise<TeamActionResult> {
  const ctx = await targetContext(profeId);
  if (!ctx.ok) return { ok: false, message: ctx.error };

  const { error } = await ctx.admin.from("profes").update({ es_admin: esAdmin }).eq("id", ctx.profeId);
  if (error) return { ok: false, message: dbErrorMessage(error, "No se pudo cambiar el rol") };
  refresh();
  return { ok: true };
}

/** Dar de baja no borra a nadie: solo le impide entrar al panel. Reactivar lo deshace. */
export async function setActivo(profeId: string, activo: boolean): Promise<TeamActionResult> {
  const ctx = await targetContext(profeId);
  if (!ctx.ok) return { ok: false, message: ctx.error };

  const { error } = await ctx.admin.from("profes").update({ activo }).eq("id", ctx.profeId);
  if (error) return { ok: false, message: dbErrorMessage(error, "No se pudo cambiar el estado") };

  // Si tenía el panel abierto, en el próximo pedido lo saca (getCurrentProfe) y la base ya no le muestra datos.
  refresh();
  return { ok: true };
}

/**
 * Elimina para siempre a un profe dado de baja: su cuenta, su fila en profes (se borra en cascada)
 * y su foto. Pide escribir su email para confirmar. Cuando haya alumnos y pagos, acá va a tener que
 * comprobar que no tenga datos cargados.
 */
export async function deleteProfe(profeId: string, emailConfirmado: string): Promise<TeamActionResult> {
  const ctx = await targetContext(profeId);
  if (!ctx.ok) return { ok: false, message: ctx.error };

  const { data: profe } = await ctx.admin
    .from("profes")
    .select("email, activo")
    .eq("id", ctx.profeId)
    .maybeSingle();
  if (!profe) return { ok: false, message: ERROR_GENERAL };
  if (profe.activo) return { ok: false, message: "Primero dalo de baja. Solo se puede eliminar a quien está dado de baja." };
  if (!profe.email || emailConfirmado.trim().toLowerCase() !== profe.email.toLowerCase()) {
    return { ok: false, message: "El email no coincide." };
  }

  // Supabase no deja borrar un usuario que todavía tiene archivos en Storage: primero va la foto.
  const storage = ctx.admin.storage.from(AVATAR_BUCKET);
  const { data: files, error: listError } = await storage.list(ctx.profeId);
  if (listError) {
    console.error("[equipo] No se pudieron listar las fotos:", listError.message);
    return { ok: false, message: ERROR_GENERAL };
  }
  if (files && files.length > 0) {
    const { error: removeError } = await storage.remove(files.map((file) => `${ctx.profeId}/${file.name}`));
    if (removeError) {
      console.error("[equipo] No se pudo borrar la foto:", removeError.message);
      return { ok: false, message: ERROR_GENERAL };
    }
  }

  const { error } = await ctx.admin.auth.admin.deleteUser(ctx.profeId);
  if (error) {
    console.error("[equipo] No se pudo eliminar el profe:", error.message);
    return { ok: false, message: ERROR_GENERAL };
  }
  refresh();
  return { ok: true };
}
