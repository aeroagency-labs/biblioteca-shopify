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

    const claims = identity as typeof identity & { role?: unknown };
    const rawRole = typeof claims.role === "string" ? claims.role : "client";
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
