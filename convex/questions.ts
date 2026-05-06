import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  getCurrentUser,
  getCurrentUserOrThrow,
  requireStaff,
} from "./_helpers";
import type { Doc, Id } from "./_generated/dataModel";

/**
 * Q&A — one-shot por dúvida (decisão 8A.i).
 * Cliente pergunta → admin/editor responde → Inês marca resolved (ou cliente
 * implicitamente aceita ao não pedir mais). Sem threading nem reply chains.
 *
 * Conteúdo Tiptap guardado como JSON serializado (string). Render no client.
 */

type QuestionWithAttachments = Doc<"questions"> & {
  attachments: Array<
    Doc<"questionAttachments"> & { url: string | null }
  >;
  asker: { name: string | null; email: string; avatarUrl: string | null };
  answerer: { name: string | null; email: string } | null;
};

async function loadAttachments(
  ctx: Parameters<typeof getCurrentUser>[0],
  questionId: Id<"questions">,
) {
  const rows = await ctx.db
    .query("questionAttachments")
    .withIndex("by_question", (q) => q.eq("questionId", questionId))
    .collect();
  return Promise.all(
    rows.map(async (a) => ({
      ...a,
      url: await ctx.storage.getUrl(a.storageId),
    })),
  );
}

async function loadAuthor(
  ctx: Parameters<typeof getCurrentUser>[0],
  userId: Id<"users">,
) {
  const u = await ctx.db.get(userId);
  if (!u) return null;
  return {
    name: u.name ?? null,
    email: u.email,
    avatarUrl: u.avatarUrl ?? null,
  };
}

/**
 * Lista as dúvidas que o user actual abriu sobre um vídeo.
 * Staff vê todas as dúvidas do vídeo.
 */
export const listByVideo = query({
  args: { videoId: v.id("videos") },
  handler: async (ctx, args): Promise<QuestionWithAttachments[]> => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    const all = await ctx.db
      .query("questions")
      .withIndex("by_video", (q) => q.eq("videoId", args.videoId))
      .order("desc")
      .collect();

    const filtered =
      user.role === "client"
        ? all.filter((q) => q.askedBy === user._id)
        : all;

    return Promise.all(
      filtered.map(async (q): Promise<QuestionWithAttachments> => {
        const [attachments, asker, answerer] = await Promise.all([
          loadAttachments(ctx, q._id),
          loadAuthor(ctx, q.askedBy),
          q.answeredBy ? loadAuthor(ctx, q.answeredBy) : Promise.resolve(null),
        ]);
        return {
          ...q,
          attachments,
          asker: asker ?? { name: null, email: "?", avatarUrl: null },
          answerer: answerer
            ? { name: answerer.name, email: answerer.email }
            : null,
        };
      }),
    );
  },
});

/**
 * Inbox para staff — dúvidas em aberto (status = "open"), ordenadas das mais
 * antigas (FIFO) para garantir que ninguém fica a aguardar muito tempo.
 * Inclui o vídeo (ou null para gerais) e o autor para listagem.
 */
export const listOpenForStaff = query({
  args: {
    status: v.optional(
      v.union(
        v.literal("open"),
        v.literal("answered"),
        v.literal("resolved"),
        v.literal("all"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user || (user.role !== "admin" && user.role !== "editor")) return [];

    const status = args.status ?? "open";

    const rows =
      status === "all"
        ? await ctx.db.query("questions").order("desc").collect()
        : await ctx.db
            .query("questions")
            .withIndex("by_status", (q) => q.eq("status", status))
            .order("desc")
            .collect();

    return Promise.all(
      rows.map(async (q) => {
        const [video, asker] = await Promise.all([
          q.videoId ? ctx.db.get(q.videoId) : Promise.resolve(null),
          loadAuthor(ctx, q.askedBy),
        ]);
        return {
          ...q,
          video: !q.videoId
            ? null
            : video
              ? { _id: video._id, title: video.title }
              : { _id: q.videoId, title: "(vídeo apagado)" },
          asker: asker ?? { name: null, email: "?", avatarUrl: null },
        };
      }),
    );
  },
});

/**
 * Lista dúvidas gerais (sem `videoId`).
 * Cliente vê só as suas; staff vê todas.
 */
export const listGeneral = query({
  args: {},
  handler: async (ctx): Promise<QuestionWithAttachments[]> => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    const all = await ctx.db
      .query("questions")
      .withIndex("by_video", (q) => q.eq("videoId", undefined))
      .order("desc")
      .collect();

    const filtered =
      user.role === "client"
        ? all.filter((q) => q.askedBy === user._id)
        : all;

    return Promise.all(
      filtered.map(async (q): Promise<QuestionWithAttachments> => {
        const [attachments, asker, answerer] = await Promise.all([
          loadAttachments(ctx, q._id),
          loadAuthor(ctx, q.askedBy),
          q.answeredBy ? loadAuthor(ctx, q.answeredBy) : Promise.resolve(null),
        ]);
        return {
          ...q,
          attachments,
          asker: asker ?? { name: null, email: "?", avatarUrl: null },
          answerer: answerer
            ? { name: answerer.name, email: answerer.email }
            : null,
        };
      }),
    );
  },
});

/**
 * Detalhe de uma dúvida — staff sempre, cliente apenas se for autor.
 */
export const getById = query({
  args: { questionId: v.id("questions") },
  handler: async (ctx, args): Promise<QuestionWithAttachments | null> => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;
    const q = await ctx.db.get(args.questionId);
    if (!q) return null;
    if (user.role === "client" && q.askedBy !== user._id) return null;

    const [attachments, asker, answerer, video] = await Promise.all([
      loadAttachments(ctx, q._id),
      loadAuthor(ctx, q.askedBy),
      q.answeredBy ? loadAuthor(ctx, q.answeredBy) : Promise.resolve(null),
      q.videoId ? ctx.db.get(q.videoId) : Promise.resolve(null),
    ]);

    return {
      ...q,
      attachments,
      asker: asker ?? { name: null, email: "?", avatarUrl: null },
      answerer: answerer
        ? { name: answerer.name, email: answerer.email }
        : null,
      // @ts-expect-error — extra field, useful para detail page
      video: video ? { _id: video._id, title: video.title } : null,
    };
  },
});

/**
 * Cliente abre uma dúvida. `questionContent` é Tiptap JSON serializado.
 * `videoId` opcional — sem este, é uma "dúvida geral" (aparece na home).
 * Anexos são linkados depois via `linkAttachment` (cliente faz upload ao
 * storage URL e regista cada storageId).
 */
export const create = mutation({
  args: {
    videoId: v.optional(v.id("videos")),
    questionContent: v.string(),
    attachmentStorageIds: v.optional(v.array(v.id("_storage"))),
    attachmentMeta: v.optional(
      v.array(
        v.object({
          storageId: v.id("_storage"),
          filename: v.string(),
          contentType: v.string(),
          size: v.number(),
        }),
      ),
    ),
  },
  returns: v.id("questions"),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);

    if (args.videoId) {
      const video = await ctx.db.get(args.videoId);
      if (!video) throw new Error("Vídeo não encontrado");
      if (!video.isPublished && user.role === "client") {
        throw new Error("Não podes abrir dúvidas em vídeos não publicados");
      }
    }

    if (!args.questionContent.trim() || args.questionContent.length < 8) {
      throw new Error("A dúvida está vazia");
    }

    const questionId = await ctx.db.insert("questions", {
      videoId: args.videoId,
      askedBy: user._id,
      questionContent: args.questionContent,
      status: "open",
    });

    if (args.attachmentMeta) {
      for (const meta of args.attachmentMeta) {
        await ctx.db.insert("questionAttachments", {
          questionId,
          storageId: meta.storageId,
          filename: meta.filename,
          contentType: meta.contentType,
          size: meta.size,
          isAnswer: false,
          uploadedBy: user._id,
        });
      }
    }

    return questionId;
  },
});

/**
 * Staff responde. `answerContent` é Tiptap JSON. Marca status como "answered".
 * Permite anexos do lado da resposta.
 */
export const answer = mutation({
  args: {
    questionId: v.id("questions"),
    answerContent: v.string(),
    attachmentMeta: v.optional(
      v.array(
        v.object({
          storageId: v.id("_storage"),
          filename: v.string(),
          contentType: v.string(),
          size: v.number(),
        }),
      ),
    ),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireStaff(ctx);
    const existing = await ctx.db.get(args.questionId);
    if (!existing) throw new Error("Dúvida não encontrada");

    if (!args.answerContent.trim() || args.answerContent.length < 4) {
      throw new Error("A resposta está vazia");
    }

    await ctx.db.patch(args.questionId, {
      answerContent: args.answerContent,
      answeredBy: user._id,
      answeredAt: Date.now(),
      status: "answered",
    });

    if (args.attachmentMeta) {
      for (const meta of args.attachmentMeta) {
        await ctx.db.insert("questionAttachments", {
          questionId: args.questionId,
          storageId: meta.storageId,
          filename: meta.filename,
          contentType: meta.contentType,
          size: meta.size,
          isAnswer: true,
          uploadedBy: user._id,
        });
      }
    }
    return null;
  },
});

/**
 * Marca como resolvida. Staff ou o próprio autor podem fazê-lo.
 */
export const resolve = mutation({
  args: { questionId: v.id("questions") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const q = await ctx.db.get(args.questionId);
    if (!q) throw new Error("Dúvida não encontrada");

    const isStaff = user.role === "admin" || user.role === "editor";
    const isAuthor = q.askedBy === user._id;
    if (!isStaff && !isAuthor) {
      throw new Error("Sem permissão para fechar esta dúvida");
    }

    await ctx.db.patch(args.questionId, { status: "resolved" });
    return null;
  },
});

/**
 * Apagar (admin only) — cliente ou autor não pode apagar histórico.
 * Cascade nos anexos. Não apaga ficheiros do storage por agora (manual review).
 */
export const remove = mutation({
  args: { questionId: v.id("questions") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireStaff(ctx);
    if (user.role !== "admin") throw new Error("Apenas admin pode apagar");

    const attachments = await ctx.db
      .query("questionAttachments")
      .withIndex("by_question", (qa) => qa.eq("questionId", args.questionId))
      .collect();
    for (const a of attachments) {
      await ctx.storage.delete(a.storageId);
      await ctx.db.delete(a._id);
    }
    await ctx.db.delete(args.questionId);
    return null;
  },
});

/**
 * Gera URL pré-assinado para upload directo de anexos.
 * Cliente faz POST do binário para esta URL, recebe `storageId`, e depois
 * passa o storageId em `create`/`answer` via `attachmentMeta`.
 */
export const generateUploadUrl = mutation({
  args: {},
  returns: v.string(),
  handler: async (ctx) => {
    await getCurrentUserOrThrow(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

/**
 * Contadores para badges no sidebar.
 *
 * - Staff: dúvidas em aberto (a aguardar resposta)
 * - Cliente: dúvidas próprias com estado "answered" (respondidas mas ainda
 *   não fechadas pelo autor → visualmente "novas respostas")
 */
export const unreadCount = query({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return 0;

    if (user.role === "admin" || user.role === "editor") {
      const open = await ctx.db
        .query("questions")
        .withIndex("by_status", (q) => q.eq("status", "open"))
        .collect();
      return open.length;
    }

    // Cliente — respondidas próprias ainda não resolvidas
    const mine = await ctx.db
      .query("questions")
      .withIndex("by_user", (q) => q.eq("askedBy", user._id))
      .collect();
    return mine.filter((q) => q.status === "answered").length;
  },
});

/**
 * Lista as dúvidas do user actual (todos os vídeos).
 * Usada na página "A minha conta" para ver respostas novas.
 */
export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    const rows = await ctx.db
      .query("questions")
      .withIndex("by_user", (q) => q.eq("askedBy", user._id))
      .order("desc")
      .collect();

    return Promise.all(
      rows.map(async (q) => {
        const video = q.videoId ? await ctx.db.get(q.videoId) : null;
        return {
          ...q,
          video: !q.videoId
            ? null
            : video
              ? { _id: video._id, title: video.title }
              : { _id: q.videoId, title: "(vídeo apagado)" },
        };
      }),
    );
  },
});

/**
 * Contagem por vídeo — usada para badge na tab "Dúvidas" do player.
 */
export const countByVideo = query({
  args: { videoId: v.id("videos") },
  returns: v.object({
    open: v.number(),
    answered: v.number(),
    resolved: v.number(),
  }),
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return { open: 0, answered: 0, resolved: 0 };

    const all = await ctx.db
      .query("questions")
      .withIndex("by_video", (q) => q.eq("videoId", args.videoId))
      .collect();

    const visible =
      user.role === "client"
        ? all.filter((q) => q.askedBy === user._id)
        : all;

    return {
      open: visible.filter((q) => q.status === "open").length,
      answered: visible.filter((q) => q.status === "answered").length,
      resolved: visible.filter((q) => q.status === "resolved").length,
    };
  },
});
