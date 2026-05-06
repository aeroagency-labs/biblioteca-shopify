import { query } from "./_generated/server";
import { getCurrentUser } from "./_helpers";
import type { Id } from "./_generated/dataModel";

/**
 * Analytics queries para o painel da Inês.
 * Todas soft check (admin only) — retornam shapes vazios para outros roles.
 *
 * Não há agregações pré-computadas em Convex; todas as queries varrem as
 * tabelas relevantes com `withIndex` e filtram in-memory. Para volumes
 * pequenos (1 admin, ~30 vídeos, ~100 clientes) isto é simples e suficiente.
 * Optimizar quando aparecer fricção real.
 */

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Resumo para os cards no topo do dashboard.
 */
export const summary = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user || user.role !== "admin") {
      return {
        viewsLast7d: 0,
        openQuestions: 0,
        activeClientsLast7d: 0,
        totalPublishedVideos: 0,
        totalClients: 0,
      };
    }

    const now = Date.now();
    const cutoff7 = now - WEEK_MS;

    const [views, openQ, answeredQ, publishedVideos, clients] =
      await Promise.all([
        ctx.db.query("videoViews").collect(),
        ctx.db
          .query("questions")
          .withIndex("by_status", (q) => q.eq("status", "open"))
          .collect(),
        ctx.db
          .query("questions")
          .withIndex("by_status", (q) => q.eq("status", "answered"))
          .collect(),
        ctx.db
          .query("videos")
          .withIndex("by_published", (q) => q.eq("isPublished", true))
          .collect(),
        ctx.db
          .query("users")
          .withIndex("by_role", (q) => q.eq("role", "client"))
          .collect(),
      ]);

    const recentViews = views.filter((v) => v.viewedAt >= cutoff7);
    const activeUserIds = new Set(recentViews.map((v) => v.userId));

    return {
      viewsLast7d: recentViews.length,
      openQuestions: openQ.length + answeredQ.length, // a aguardar fecho
      activeClientsLast7d: activeUserIds.size,
      totalPublishedVideos: publishedVideos.length,
      totalClients: clients.length,
    };
  },
});

/**
 * Top vídeos por número total de visualizações.
 */
export const topVideos = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user || user.role !== "admin") return [];

    const views = await ctx.db.query("videoViews").collect();
    const byVideo = new Map<Id<"videos">, number>();
    for (const v of views) {
      byVideo.set(v.videoId, (byVideo.get(v.videoId) ?? 0) + 1);
    }

    const ranked = Array.from(byVideo.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    const enriched = await Promise.all(
      ranked.map(async ([videoId, count]) => {
        const video = await ctx.db.get(videoId);
        if (!video) return null;
        return {
          _id: video._id,
          title: video.title,
          isPublished: video.isPublished,
          views: count,
        };
      }),
    );

    return enriched.filter((v): v is NonNullable<typeof v> => v !== null);
  },
});

/**
 * Vídeos com mais dúvidas em aberto/respondidas (sinal de confusão).
 */
export const videosWithOpenQuestions = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user || user.role !== "admin") return [];

    const [openQs, answeredQs] = await Promise.all([
      ctx.db
        .query("questions")
        .withIndex("by_status", (q) => q.eq("status", "open"))
        .collect(),
      ctx.db
        .query("questions")
        .withIndex("by_status", (q) => q.eq("status", "answered"))
        .collect(),
    ]);

    const all = [...openQs, ...answeredQs];
    const byVideo = new Map<Id<"videos">, { open: number; answered: number }>();
    for (const q of all) {
      if (!q.videoId) continue; // dúvidas gerais não contam aqui
      const e = byVideo.get(q.videoId) ?? { open: 0, answered: 0 };
      if (q.status === "open") e.open += 1;
      else e.answered += 1;
      byVideo.set(q.videoId, e);
    }

    const enriched = await Promise.all(
      Array.from(byVideo.entries()).map(async ([videoId, counts]) => {
        const video = await ctx.db.get(videoId);
        if (!video) return null;
        return {
          _id: video._id,
          title: video.title,
          ...counts,
        };
      }),
    );

    return enriched
      .filter((v): v is NonNullable<typeof v> => v !== null)
      .sort((a, b) => b.open + b.answered - (a.open + a.answered))
      .slice(0, 10);
  },
});

/**
 * Clientes mais activos nos últimos 30d.
 */
export const recentlyActiveClients = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user || user.role !== "admin") return [];

    const cutoff = Date.now() - MONTH_MS;
    const views = await ctx.db.query("videoViews").collect();
    const recent = views.filter((v) => v.viewedAt >= cutoff);

    const byUser = new Map<Id<"users">, number>();
    for (const v of recent) {
      byUser.set(v.userId, (byUser.get(v.userId) ?? 0) + 1);
    }

    const ranked = Array.from(byUser.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    const enriched = await Promise.all(
      ranked.map(async ([userId, count]) => {
        const u = await ctx.db.get(userId);
        if (!u) return null;
        return {
          _id: u._id,
          name: u.name ?? null,
          email: u.email,
          views: count,
        };
      }),
    );

    return enriched.filter((v): v is NonNullable<typeof v> => v !== null);
  },
});
