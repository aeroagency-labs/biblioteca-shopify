import type { QueryCtx, MutationCtx } from "./_generated/server";

/**
 * Helpers partilhados — reduzem duplicação de role checks.
 */

export type Role = "admin" | "client";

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
 * Como `getCurrentUser`, mas nega leitura a clientes desativados.
 * - Admin: sempre devolvido.
 * - Cliente: só se `isActive`.
 * - Sem sessão / sem registo / cliente inativo: `null`.
 *
 * Usar nas queries que servem conteúdo ao cliente — assim "Desativar
 * cliente" corta mesmo o acesso à biblioteca (não só o tracking de views).
 * Os guards `if (!user) return [...]` existentes tratam o caso `null`.
 */
export async function getActiveViewer(ctx: QueryCtx | MutationCtx) {
  const user = await getCurrentUser(ctx);
  if (!user) return null;
  if (user.role !== "admin" && !user.isActive) return null;
  return user;
}

/**
 * Visibilidade de uma tag para um user específico.
 * - Tags públicas → visíveis a todos
 * - Tags privadas → só visíveis a admin E aos clientes em `allowedUserIds`
 */
export function isTagVisibleTo(
  tag: { isPrivate?: boolean; allowedUserIds?: Array<unknown> },
  user: { _id: unknown; role: Role },
): boolean {
  if (user.role === "admin") return true;
  if (!tag.isPrivate) return true;
  return (tag.allowedUserIds ?? []).some((id) => id === user._id);
}

/**
 * Visibilidade de um vídeo para um user específico.
 * - Sem tags → visível a todos (default público)
 * - Tem pelo menos uma tag pública → visível
 * - Só tags privadas → visível se user estiver em allowedUserIds de pelo
 *   menos uma delas
 */
export async function isVideoVisibleTo(
  ctx: QueryCtx | MutationCtx,
  videoId: import("./_generated/dataModel").Id<"videos">,
  user: { _id: import("./_generated/dataModel").Id<"users">; role: Role },
): Promise<boolean> {
  if (user.role === "admin") return true;

  const rels = await ctx.db
    .query("videoTags")
    .withIndex("by_video", (q) => q.eq("videoId", videoId))
    .collect();

  if (rels.length === 0) return true; // sem tags = público

  for (const r of rels) {
    const tag = await ctx.db.get(r.tagId);
    if (!tag) continue;
    if (!tag.isPrivate) return true;
    if ((tag.allowedUserIds ?? []).includes(user._id)) return true;
  }
  return false;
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
