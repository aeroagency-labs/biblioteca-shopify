import type { QueryCtx, MutationCtx } from "./_generated/server";

/**
 * Helpers partilhados — reduzem duplicação de role checks.
 */

export type Role = "admin" | "editor" | "client";

export async function getCurrentUserOrThrow(
  ctx: QueryCtx | MutationCtx,
) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Não autenticado");

  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
    .first();

  if (!user) throw new Error("Utilizador não sincronizado — recarrega a página");
  if (!user.isActive) throw new Error("Conta desativada");

  return user;
}

export async function requireRole(
  ctx: QueryCtx | MutationCtx,
  allowed: Role[],
) {
  const user = await getCurrentUserOrThrow(ctx);
  if (!allowed.includes(user.role)) {
    throw new Error(
      `Permissão insuficiente. Requer: ${allowed.join(" ou ")}.`,
    );
  }
  return user;
}

export const requireAdmin = (ctx: QueryCtx | MutationCtx) =>
  requireRole(ctx, ["admin"]);

export const requireStaff = (ctx: QueryCtx | MutationCtx) =>
  requireRole(ctx, ["admin", "editor"]);

/**
 * Para queries com role check soft (não throw, retorna null/[] se não autorizado).
 */
export async function getCurrentUser(ctx: QueryCtx | MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  return await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
    .first();
}

/**
 * Slugify simples para tag.slug.
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
