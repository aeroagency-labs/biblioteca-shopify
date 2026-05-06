import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  getCurrentUser,
  getCurrentUserOrThrow,
  isVideoVisibleTo,
  requireAdmin,
} from "./_helpers";
import type { Id, Doc } from "./_generated/dataModel";

/**
 * Lista vídeos. Cliente vê apenas publicados; admin/editor vê todos por default.
 * Cada vídeo retorna com as tags pré-resolvidas (M:N join hand-rolled).
 */
export const list = query({
  args: {
    onlyPublished: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    const onlyPublished = args.onlyPublished ?? user.role === "client";

    const videos = onlyPublished
      ? await ctx.db
          .query("videos")
          .withIndex("by_published", (q) => q.eq("isPublished", true))
          .order("desc")
          .collect()
      : await ctx.db.query("videos").order("desc").collect();

    // Buscar tags em batch + filtrar por visibilidade do user
    const enriched = await Promise.all(
      videos.map(async (video) => {
        const relations = await ctx.db
          .query("videoTags")
          .withIndex("by_video", (q) => q.eq("videoId", video._id))
          .collect();
        const tags = await Promise.all(
          relations.map((r) => ctx.db.get(r.tagId)),
        );
        const tagDocs = tags.filter((t): t is Doc<"tags"> => t !== null);
        return { ...video, tags: tagDocs, _allTags: tagDocs };
      }),
    );

    if (user.role !== "client") {
      return enriched.map(({ _allTags: _, ...rest }) => rest);
    }

    // Cliente: filtra vídeos com pelo menos uma tag visível, e
    // esconde tags privadas alheias da lista exibida.
    return enriched
      .filter((v) => {
        if (v._allTags.length === 0) return true; // sem tags = público
        return v._allTags.some(
          (t) =>
            !t.isPrivate ||
            (t.allowedUserIds ?? []).includes(user._id),
        );
      })
      .map((v) => ({
        ...v,
        tags: v._allTags.filter(
          (t) =>
            !t.isPrivate ||
            (t.allowedUserIds ?? []).includes(user._id),
        ),
        _allTags: undefined,
      }))
      .map(({ _allTags: _, ...rest }) => rest);
  },
});

export const getById = query({
  args: { videoId: v.id("videos") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;

    const video = await ctx.db.get(args.videoId);
    if (!video) return null;
    if (!video.isPublished && user.role === "client") return null;

    if (!(await isVideoVisibleTo(ctx, video._id, user))) return null;

    const relations = await ctx.db
      .query("videoTags")
      .withIndex("by_video", (q) => q.eq("videoId", video._id))
      .collect();
    const tags = await Promise.all(relations.map((r) => ctx.db.get(r.tagId)));
    const tagDocs = tags.filter((t): t is Doc<"tags"> => t !== null);

    // Cliente: esconde tags privadas alheias na lista exibida
    const visibleTags =
      user.role === "client"
        ? tagDocs.filter(
            (t) =>
              !t.isPrivate ||
              (t.allowedUserIds ?? []).includes(user._id),
          )
        : tagDocs;

    return {
      ...video,
      tags: visibleTags,
    };
  },
});

export const listByTag = query({
  args: { tagId: v.id("tags") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    // Verifica visibilidade da tag para cliente
    const tag = await ctx.db.get(args.tagId);
    if (!tag) return [];
    if (
      user.role === "client" &&
      tag.isPrivate &&
      !(tag.allowedUserIds ?? []).includes(user._id)
    ) {
      return [];
    }

    const relations = await ctx.db
      .query("videoTags")
      .withIndex("by_tag", (q) => q.eq("tagId", args.tagId))
      .collect();

    const videos = await Promise.all(
      relations.map((r) => ctx.db.get(r.videoId)),
    );

    const filtered = videos
      .filter((v): v is Doc<"videos"> => v !== null)
      .filter((v) => v.isPublished || user.role !== "client");

    if (user.role !== "client") {
      return filtered.sort((a, b) => b._creationTime - a._creationTime);
    }

    // Aplicar visibilidade total (vídeo pode ter outras tags privadas)
    const visible: Doc<"videos">[] = [];
    for (const v of filtered) {
      if (await isVideoVisibleTo(ctx, v._id, user)) visible.push(v);
    }
    return visible.sort((a, b) => b._creationTime - a._creationTime);
  },
});

/**
 * Vídeos relacionados — automático: partilha pelo menos 1 tag (decisão 7.A).
 * Limite default: 4. Exclui o próprio vídeo.
 */
export const listRelated = query({
  args: {
    videoId: v.id("videos"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    const limit = args.limit ?? 4;
    const ownTags = await ctx.db
      .query("videoTags")
      .withIndex("by_video", (q) => q.eq("videoId", args.videoId))
      .collect();

    if (ownTags.length === 0) return [];

    const candidateIds = new Set<Id<"videos">>();
    for (const t of ownTags) {
      const rels = await ctx.db
        .query("videoTags")
        .withIndex("by_tag", (q) => q.eq("tagId", t.tagId))
        .collect();
      for (const r of rels) {
        if (r.videoId !== args.videoId) candidateIds.add(r.videoId);
      }
    }

    const videos = await Promise.all(
      Array.from(candidateIds).map((id) => ctx.db.get(id)),
    );

    const published = videos
      .filter((v): v is Doc<"videos"> => v !== null)
      .filter((v) => v.isPublished);

    if (user.role !== "client") {
      return published
        .sort((a, b) => b._creationTime - a._creationTime)
        .slice(0, limit);
    }

    const visible: Doc<"videos">[] = [];
    for (const v of published) {
      if (await isVideoVisibleTo(ctx, v._id, user)) visible.push(v);
    }
    return visible
      .sort((a, b) => b._creationTime - a._creationTime)
      .slice(0, limit);
  },
});

/**
 * Vídeo de boas-vindas (welcome) destacado na homepage.
 */
export const getWelcome = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;

    const welcome = await ctx.db
      .query("videos")
      .withIndex("by_welcome", (q) =>
        q.eq("isWelcome", true).eq("isPublished", true),
      )
      .first();
    if (!welcome) return null;

    if (!(await isVideoVisibleTo(ctx, welcome._id, user))) return null;
    return welcome;
  },
});

/**
 * Pesquisa por título (search index). Apenas vídeos publicados (para clientes).
 */
export const search = query({
  args: { query: v.string() },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];
    const trimmed = args.query.trim();
    if (!trimmed) return [];

    const results = await ctx.db
      .query("videos")
      .withSearchIndex("search_videos", (q) =>
        q.search("title", trimmed).eq("isPublished", true),
      )
      .take(40);

    if (user.role !== "client") return results.slice(0, 20);

    const visible: Doc<"videos">[] = [];
    for (const v of results) {
      if (await isVideoVisibleTo(ctx, v._id, user)) {
        visible.push(v);
        if (visible.length >= 20) break;
      }
    }
    return visible;
  },
});

/**
 * Cria vídeo. Admin only. Atribui tags em batch via setTags.
 */
export const create = mutation({
  args: {
    title: v.string(),
    description: v.string(),
    bunnyVideoId: v.string(),
    bunnyLibraryId: v.string(),
    thumbnailUrl: v.optional(v.string()),
    durationSeconds: v.optional(v.number()),
    tagIds: v.array(v.id("tags")),
    isPublished: v.boolean(),
    isWelcome: v.boolean(),
  },
  returns: v.id("videos"),
  handler: async (ctx, args) => {
    const user = await requireAdmin(ctx);

    // Se vai marcar como welcome, desmarca os outros
    if (args.isWelcome) {
      const currentWelcomes = await ctx.db
        .query("videos")
        .withIndex("by_welcome", (q) => q.eq("isWelcome", true))
        .collect();
      for (const w of currentWelcomes) {
        await ctx.db.patch(w._id, { isWelcome: false });
      }
    }

    const videoId = await ctx.db.insert("videos", {
      title: args.title,
      description: args.description,
      bunnyVideoId: args.bunnyVideoId,
      bunnyLibraryId: args.bunnyLibraryId,
      thumbnailUrl: args.thumbnailUrl,
      durationSeconds: args.durationSeconds,
      isPublished: args.isPublished,
      isWelcome: args.isWelcome,
      publishedAt: args.isPublished ? Date.now() : undefined,
      createdBy: user._id,
    });

    for (const tagId of args.tagIds) {
      await ctx.db.insert("videoTags", { videoId, tagId });
    }

    return videoId;
  },
});

export const update = mutation({
  args: {
    videoId: v.id("videos"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    bunnyVideoId: v.optional(v.string()),
    bunnyLibraryId: v.optional(v.string()),
    thumbnailUrl: v.optional(v.string()),
    durationSeconds: v.optional(v.number()),
    tagIds: v.optional(v.array(v.id("tags"))),
    isPublished: v.optional(v.boolean()),
    isWelcome: v.optional(v.boolean()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.get(args.videoId);
    if (!existing) throw new Error("Vídeo não encontrado");

    const patch: Record<string, unknown> = {};
    if (args.title !== undefined) patch.title = args.title;
    if (args.description !== undefined) patch.description = args.description;
    if (args.bunnyVideoId !== undefined) patch.bunnyVideoId = args.bunnyVideoId;
    if (args.bunnyLibraryId !== undefined)
      patch.bunnyLibraryId = args.bunnyLibraryId;
    if (args.thumbnailUrl !== undefined) patch.thumbnailUrl = args.thumbnailUrl;
    if (args.durationSeconds !== undefined)
      patch.durationSeconds = args.durationSeconds;

    if (args.isPublished !== undefined) {
      patch.isPublished = args.isPublished;
      if (args.isPublished && !existing.publishedAt) {
        patch.publishedAt = Date.now();
      }
    }

    if (args.isWelcome === true && !existing.isWelcome) {
      const others = await ctx.db
        .query("videos")
        .withIndex("by_welcome", (q) => q.eq("isWelcome", true))
        .collect();
      for (const o of others) {
        if (o._id !== args.videoId) await ctx.db.patch(o._id, { isWelcome: false });
      }
      patch.isWelcome = true;
    } else if (args.isWelcome === false) {
      patch.isWelcome = false;
    }

    await ctx.db.patch(args.videoId, patch);

    // Substitui set de tags se fornecido
    if (args.tagIds !== undefined) {
      const old = await ctx.db
        .query("videoTags")
        .withIndex("by_video", (q) => q.eq("videoId", args.videoId))
        .collect();
      for (const r of old) await ctx.db.delete(r._id);
      for (const tagId of args.tagIds) {
        await ctx.db.insert("videoTags", { videoId: args.videoId, tagId });
      }
    }

    return null;
  },
});

export const remove = mutation({
  args: { videoId: v.id("videos") },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    // Apaga relações
    const relations = await ctx.db
      .query("videoTags")
      .withIndex("by_video", (q) => q.eq("videoId", args.videoId))
      .collect();
    for (const r of relations) await ctx.db.delete(r._id);

    // Apaga questions ligadas
    const questions = await ctx.db
      .query("questions")
      .withIndex("by_video", (q) => q.eq("videoId", args.videoId))
      .collect();
    for (const q of questions) {
      const attachments = await ctx.db
        .query("questionAttachments")
        .withIndex("by_question", (qa) => qa.eq("questionId", q._id))
        .collect();
      for (const a of attachments) await ctx.db.delete(a._id);
      await ctx.db.delete(q._id);
    }

    // Apaga views
    const views = await ctx.db
      .query("videoViews")
      .withIndex("by_video", (q) => q.eq("videoId", args.videoId))
      .collect();
    for (const v of views) await ctx.db.delete(v._id);

    await ctx.db.delete(args.videoId);
    return null;
  },
});

/**
 * Marca um vídeo como visto pelo user actual (catálogo plano não exige progresso,
 * mas registamos para analytics + "última visita").
 */
export const markView = mutation({
  args: {
    videoId: v.id("videos"),
    progressSeconds: v.optional(v.number()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const existing = await ctx.db
      .query("videoViews")
      .withIndex("by_video_user", (q) =>
        q.eq("videoId", args.videoId).eq("userId", user._id),
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        viewedAt: Date.now(),
        progressSeconds: args.progressSeconds ?? existing.progressSeconds,
      });
    } else {
      await ctx.db.insert("videoViews", {
        videoId: args.videoId,
        userId: user._id,
        viewedAt: Date.now(),
        progressSeconds: args.progressSeconds,
      });
    }
    return null;
  },
});
