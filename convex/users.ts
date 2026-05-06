import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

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
      metadata?: { role?: unknown };
      role?: unknown;
    };
    const rawRole =
      typeof claims.metadata?.role === "string"
        ? claims.metadata.role
        : typeof claims.role === "string"
          ? claims.role
          : "client";
    const role: "admin" | "editor" | "client" =
      rawRole === "admin" || rawRole === "editor" ? rawRole : "client";

    const email = identity.email ?? "";
    const fallbackName = [identity.givenName, identity.familyName]
      .filter(Boolean)
      .join(" ");
    const name = identity.name ?? (fallbackName || undefined);
    const avatarUrl = identity.pictureUrl ?? undefined;

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        email,
        name,
        avatarUrl,
        role,
        lastSeenAt: Date.now(),
      });
      return existing._id;
    }

    return await ctx.db.insert("users", {
      clerkId: identity.subject,
      email,
      name,
      avatarUrl,
      role,
      isActive: true,
      lastSeenAt: Date.now(),
    });
  },
});

/**
 * Admin-only: muda o role de um user.
 * Exige que o caller seja admin.
 */
export const setRole = mutation({
  args: {
    userId: v.id("users"),
    role: v.union(
      v.literal("admin"),
      v.literal("editor"),
      v.literal("client"),
    ),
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
 * Admin/editor: lista todos os utilizadores.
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

    if (!caller || (caller.role !== "admin" && caller.role !== "editor")) {
      return [];
    }

    return await ctx.db.query("users").collect();
  },
});

/**
 * Admin: lista clientes (role=client) enriquecida com:
 * - viewsLast30d  — contagem de videoViews na janela
 * - openQuestions — dúvidas abertas pelo user ainda em aberto/respondidas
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

        const questions = await ctx.db
          .query("questions")
          .withIndex("by_user", (q) => q.eq("askedBy", u._id))
          .collect();
        const openQuestions = questions.filter(
          (q) => q.status !== "resolved",
        ).length;

        return {
          ...u,
          viewsLast30d: recentViews,
          totalViews: views.length,
          openQuestions,
        };
      }),
    );
  },
});

/**
 * Lista equipa (role admin/editor). Usada em /admin/equipa (Fase 6).
 * Já útil para diferenciar staff dos clientes em listagens.
 */
export const listStaff = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const caller = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();
    if (!caller || caller.role !== "admin") return [];

    const admins = await ctx.db
      .query("users")
      .withIndex("by_role", (q) => q.eq("role", "admin"))
      .collect();
    const editors = await ctx.db
      .query("users")
      .withIndex("by_role", (q) => q.eq("role", "editor"))
      .collect();
    return [...admins, ...editors];
  },
});
