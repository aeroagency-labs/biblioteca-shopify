import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  getActiveViewer,
  isTagVisibleTo,
  requireAdmin,
  slugify,
} from "./_helpers";

/**
 * Lista todas as tags ordenadas. Acessível a qualquer user autenticado.
 * Cliente vê apenas tags públicas + privadas onde está em allowedUserIds.
 * Staff vê todas.
 */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const user = await getActiveViewer(ctx);
    if (!user) return [];
    const tags = await ctx.db.query("tags").withIndex("by_order").collect();
    return tags.filter((t) => isTagVisibleTo(t, user));
  },
});

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const user = await getActiveViewer(ctx);
    if (!user) return null;
    const tag = await ctx.db
      .query("tags")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (!tag) return null;
    if (!isTagVisibleTo(tag, user)) return null;
    return tag;
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    color: v.optional(v.string()),
    icon: v.optional(v.string()),
    isPrivate: v.optional(v.boolean()),
    allowedUserIds: v.optional(v.array(v.id("users"))),
  },
  returns: v.id("tags"),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const slug = slugify(args.name);
    if (!slug) throw new Error("Nome inválido");

    const existing = await ctx.db
      .query("tags")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();
    if (existing) throw new Error(`Já existe uma tag com slug "${slug}"`);

    // Próxima posição = max(order) + 1
    const last = await ctx.db
      .query("tags")
      .withIndex("by_order")
      .order("desc")
      .first();
    const order = (last?.order ?? -1) + 1;

    return await ctx.db.insert("tags", {
      name: args.name,
      slug,
      color: args.color,
      icon: args.icon,
      order,
      isPrivate: args.isPrivate ?? false,
      allowedUserIds: args.isPrivate ? (args.allowedUserIds ?? []) : undefined,
    });
  },
});

export const update = mutation({
  args: {
    tagId: v.id("tags"),
    name: v.optional(v.string()),
    color: v.optional(v.string()),
    icon: v.optional(v.string()),
    isPrivate: v.optional(v.boolean()),
    allowedUserIds: v.optional(v.array(v.id("users"))),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get(args.tagId);
    if (!existing) throw new Error("Tag não encontrada");

    const patch: Record<string, unknown> = {};
    if (args.name !== undefined) {
      patch.name = args.name;
      const newSlug = slugify(args.name);
      if (newSlug !== existing.slug) {
        const conflict = await ctx.db
          .query("tags")
          .withIndex("by_slug", (q) => q.eq("slug", newSlug))
          .first();
        if (conflict && conflict._id !== args.tagId) {
          throw new Error(`Já existe uma tag com slug "${newSlug}"`);
        }
        patch.slug = newSlug;
      }
    }
    if (args.color !== undefined) patch.color = args.color;
    if (args.icon !== undefined) patch.icon = args.icon;
    if (args.isPrivate !== undefined) {
      patch.isPrivate = args.isPrivate;
      // Limpa allowedUserIds quando passa a pública
      if (!args.isPrivate) patch.allowedUserIds = undefined;
    }
    if (args.allowedUserIds !== undefined) {
      patch.allowedUserIds = args.allowedUserIds;
    }

    await ctx.db.patch(args.tagId, patch);
    return null;
  },
});

export const remove = mutation({
  args: { tagId: v.id("tags") },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    // Apaga relações videoTags primeiro
    const relations = await ctx.db
      .query("videoTags")
      .withIndex("by_tag", (q) => q.eq("tagId", args.tagId))
      .collect();
    for (const rel of relations) {
      await ctx.db.delete(rel._id);
    }

    await ctx.db.delete(args.tagId);
    return null;
  },
});

/**
 * Reordena: aplica order=index a cada tagId pela ordem em que vêm.
 */
export const reorder = mutation({
  args: { tagIds: v.array(v.id("tags")) },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    for (let i = 0; i < args.tagIds.length; i++) {
      await ctx.db.patch(args.tagIds[i], { order: i });
    }
    return null;
  },
});
