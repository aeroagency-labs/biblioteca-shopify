import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser, requireAdmin } from "./_helpers";

/**
 * Settings — key/value flexível para evitar migrações.
 *
 * Keys conhecidas:
 * - `brand.color`     — cor de destaque (hex/oklch)
 * - `brand.logoUrl`   — URL do logo da Inês (override do logo default)
 * - `brand.tagline`   — tagline curta no header / sobre
 * - `app.notice`      — banner global opcional para clientes
 *
 * Todas as keys lidas pelo cliente são públicas (não persistir secrets aqui).
 */

export const get = query({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    // Setting é leitura pública para todos os authenticated users (branding
    // aparece no header dos clientes).
    const user = await getCurrentUser(ctx);
    if (!user) return null;

    const row = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .first();
    return row?.value ?? null;
  },
});

/**
 * Lê várias keys de uma vez (evita 1 query por key no client).
 */
export const getMany = query({
  args: { keys: v.array(v.string()) },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return {} as Record<string, unknown>;

    const out: Record<string, unknown> = {};
    for (const key of args.keys) {
      const row = await ctx.db
        .query("settings")
        .withIndex("by_key", (q) => q.eq("key", key))
        .first();
      out[key] = row?.value ?? null;
    }
    return out;
  },
});

export const set = mutation({
  args: {
    key: v.string(),
    value: v.any(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const existing = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        value: args.value,
        updatedBy: admin._id,
        updatedAt: Date.now(),
      });
    } else {
      await ctx.db.insert("settings", {
        key: args.key,
        value: args.value,
        updatedBy: admin._id,
        updatedAt: Date.now(),
      });
    }
    return null;
  },
});

export const remove = mutation({
  args: { key: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const existing = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .first();
    if (existing) await ctx.db.delete(existing._id);
    return null;
  },
});
