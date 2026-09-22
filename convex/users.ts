import { v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
  type MutationCtx,
} from "./_generated/server";
import type { Id } from "./_generated/dataModel";

function readMetadataString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : undefined;
}

function readMetadataTagIds(value: unknown): Id<"tags">[] {
  if (!Array.isArray(value)) return [];
  return value.filter((id): id is Id<"tags"> => typeof id === "string");
}

async function grantPrivateTagAccess(
  ctx: MutationCtx,
  userId: Id<"users">,
  tagIds: Id<"tags">[],
) {
  for (const tagId of Array.from(new Set(tagIds))) {
    const tag = await ctx.db.get(tagId);
    if (!tag?.isPrivate) continue;

    const allowedUserIds = tag.allowedUserIds ?? [];
    if (allowedUserIds.includes(userId)) continue;

    await ctx.db.patch(tag._id, {
      allowedUserIds: [...allowedUserIds, userId],
    });
  }
}

/**
 * Lê o utilizador actualmente autenticado.
 * Retorna `null` se não houver sessão ou se o utilizador ainda não foi
 * sincronizado da Clerk (raro — o `upsertFromIdentity` corre no client logo após login).
 */
export const current = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();
  },
});

/**
 * Sincroniza o utilizador actual da Clerk para a tabela `users`.
 * Chamado pelo client após `useAuth().isLoaded && isSignedIn`.
 *
 * Roles vêm de Clerk public metadata (`metadata.role`). Default: "client".
 * O JWT template "convex" deve incluir esse claim.
 */
export const upsertFromIdentity = mutation({
  args: {},
  returns: v.id("users"),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Não autenticado");
    }

    // O JWT template "convex" inclui o claim `metadata` (de
    // `{{user.public_metadata}}`). O role vive em `metadata.role`.
    // Fallback: procurar `role` top-level se algum dia o token tiver
    // outro shape.
    const claims = identity as typeof identity & {
      metadata?: {
        role?: unknown;
        clientName?: unknown;
        brandName?: unknown;
        privateTagIds?: unknown;
      };
      role?: unknown;
    };
    const rawRole =
      typeof claims.metadata?.role === "string"
        ? claims.metadata.role
        : typeof claims.role === "string"
          ? claims.role
          : "client";
    const role: "admin" | "client" = rawRole === "admin" ? "admin" : "client";

    const email = identity.email ?? "";
    const metadataName = readMetadataString(claims.metadata?.clientName);
    const brandName = readMetadataString(claims.metadata?.brandName);
    const privateTagIds = readMetadataTagIds(claims.metadata?.privateTagIds);
    const fallbackName = [identity.givenName, identity.familyName]
      .filter(Boolean)
      .join(" ");
    const name = metadataName ?? identity.name ?? (fallbackName || undefined);
    const avatarUrl = identity.pictureUrl ?? undefined;

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        email,
        name,
        ...(brandName ? { brandName } : {}),
        avatarUrl,
        role,
        lastSeenAt: Date.now(),
      });
      await grantPrivateTagAccess(ctx, existing._id, privateTagIds);
      return existing._id;
    }

    const userId = await ctx.db.insert("users", {
      clerkId: identity.subject,
      email,
      name,
      brandName,
      avatarUrl,
      role,
      isActive: true,
      lastSeenAt: Date.now(),
    });
    await grantPrivateTagAccess(ctx, userId, privateTagIds);
    return userId;
  },
});

/**
 * Admin-only: muda o role de um user.
 * Exige que o caller seja admin.
 */
export const setRole = mutation({
  args: {
    userId: v.id("users"),
    role: v.union(v.literal("admin"), v.literal("client")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Não autenticado");

    const caller = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!caller || caller.role !== "admin") {
      throw new Error("Apenas admin pode mudar roles");
    }

    await ctx.db.patch(args.userId, { role: args.role });
    return null;
  },
});

/**
 * Admin-only: desactiva um user (mantém histórico de Q&A, mas tira acesso).
 */
export const setActive = mutation({
  args: {
    userId: v.id("users"),
    isActive: v.boolean(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Não autenticado");

    const caller = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!caller || caller.role !== "admin") {
      throw new Error("Apenas admin pode (des)activar utilizadores");
    }

    await ctx.db.patch(args.userId, { isActive: args.isActive });
    return null;
  },
});

/**
 * Interno: lê um user por Id. Só chamado por acções server-side já
 * autenticadas (ex: `usersAdmin.deleteClient`). Não exposto ao cliente.
 */
export const getById = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.userId);
  },
});

/**
 * Interno: procura um user pelo id do Clerk.
 * Usado pelas acções administrativas para distinguir contas activas de
 * contas que ficaram apenas no Clerk antes da primeira sincronização.
 */
export const getByClerkId = internalQuery({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .unique();
  },
});

/**
 * Interno: devolve quais dos ids Clerk indicados já foram sincronizados.
 * A lista de entrada vem da página limitada do Clerk, portanto é sempre finita.
 */
export const getExistingClerkIds = internalQuery({
  args: { clerkIds: v.array(v.string()) },
  returns: v.array(v.string()),
  handler: async (ctx, args) => {
    const existingIds: string[] = [];
    for (const clerkId of args.clerkIds) {
      const user = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", clerkId))
        .unique();
      if (user) existingIds.push(clerkId);
    }
    return existingIds;
  },
});

/**
 * Interno: apaga definitivamente um user e tudo o que lhe pertence:
 * - `videoViews` desse user
 * - remove o user de `tags.allowedUserIds` (acesso a categorias privadas)
 * - limpa `invitedBy` em users que ele tenha convidado
 * - apaga a própria linha
 *
 * NÃO apaga a conta no Clerk — isso é feito na acção `usersAdmin.deleteClient`
 * (runtime Node) que chama este purge depois. Sem auth gate próprio: só é
 * invocável internamente, e o caller (a acção) já validou que é admin.
 */
export const purge = internalMutation({
  args: { userId: v.id("users") },
  returns: v.null(),
  handler: async (ctx, args) => {
    // Views do user
    const views = await ctx.db
      .query("videoViews")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();
    for (const view of views) await ctx.db.delete(view._id);

    // Remove acesso a categorias privadas
    const tags = await ctx.db.query("tags").collect();
    for (const tag of tags) {
      if (tag.allowedUserIds?.includes(args.userId)) {
        await ctx.db.patch(tag._id, {
          allowedUserIds: tag.allowedUserIds.filter(
            (id) => id !== args.userId,
          ),
        });
      }
    }

    // Limpa referências invitedBy (cosmético, evita Id pendurado)
    const invitees = await ctx.db.query("users").collect();
    for (const u of invitees) {
      if (u.invitedBy === args.userId) {
        await ctx.db.patch(u._id, { invitedBy: undefined });
      }
    }

    await ctx.db.delete(args.userId);
    return null;
  },
});

/**
 * Admin: lista todos os utilizadores.
 */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const caller = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!caller || caller.role !== "admin") return [];

    return await ctx.db.query("users").collect();
  },
});

/**
 * Admin: lista clientes (role=client) enriquecida com:
 * - viewsLast30d  — contagem de videoViews na janela
 * - totalViews    — contagem total de videoViews
 *
 * Usado na tabela de `/admin/clientes`.
 */
export const listClientsWithActivity = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const caller = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!caller || caller.role !== "admin") return [];

    const clients = await ctx.db
      .query("users")
      .withIndex("by_role", (q) => q.eq("role", "client"))
      .collect();

    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;

    return Promise.all(
      clients.map(async (u) => {
        const views = await ctx.db
          .query("videoViews")
          .withIndex("by_user", (q) => q.eq("userId", u._id))
          .collect();
        const recentViews = views.filter((v) => v.viewedAt >= cutoff).length;

        return {
          ...u,
          viewsLast30d: recentViews,
          totalViews: views.length,
        };
      }),
    );
  },
});
