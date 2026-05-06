import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * Biblioteca Shopify — Convex schema
 *
 * Decisões fixadas no BRIEF.md:
 * - 1 conta por cliente, sem multi-user
 * - Roles: admin (Inês), editor (equipa), client (donos de loja)
 * - Catálogo plano com múltiplas tags por vídeo (M:N)
 * - Q&A one-shot (sem threading)
 * - Vídeos hospedados em Bunny.net (apenas guardamos IDs)
 * - Anexos em dúvidas via Convex File Storage
 */
export default defineSchema({
  /**
   * Users — espelho do Clerk + dados de domínio.
   * Sincronizado via webhook Clerk → Convex em api/webhooks/clerk.
   */
  users: defineTable({
    clerkId: v.string(),
    email: v.string(),
    name: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),

    role: v.union(
      v.literal("admin"),
      v.literal("editor"),
      v.literal("client"),
    ),
    isActive: v.boolean(),

    invitedBy: v.optional(v.id("users")),
    invitedAt: v.optional(v.number()),
    lastSeenAt: v.optional(v.number()),
  })
    .index("by_clerk_id", ["clerkId"])
    .index("by_role", ["role"])
    .index("by_email", ["email"]),

  /**
   * Tags / Categorias — uma única tabela usada para "categorias em destaque".
   * Decisão: múltiplas tags por vídeo (10A.ii). Order define a posição na grelha.
   */
  tags: defineTable({
    name: v.string(),
    slug: v.string(),
    color: v.optional(v.string()),
    icon: v.optional(v.string()),
    order: v.number(),
    /**
     * Categoria privada — só visível a clientes em `allowedUserIds`.
     * Default: undefined/false = pública. Staff vê sempre.
     */
    isPrivate: v.optional(v.boolean()),
    allowedUserIds: v.optional(v.array(v.id("users"))),
  })
    .index("by_slug", ["slug"])
    .index("by_order", ["order"]),

  /**
   * Videos — apenas metadados. O ficheiro vive no Bunny Stream library.
   * Inês cola Video ID + thumbnail URL (decisão 4.2.B: upload manual no Bunny).
   */
  videos: defineTable({
    title: v.string(),
    description: v.string(),

    // Bunny.net Stream
    bunnyVideoId: v.string(),
    bunnyLibraryId: v.string(),
    thumbnailUrl: v.optional(v.string()),
    durationSeconds: v.optional(v.number()),

    isPublished: v.boolean(),
    /** Vídeo "Começa por aqui" destacado na homepage (decisão 10D.iii) */
    isWelcome: v.boolean(),

    publishedAt: v.optional(v.number()),
    createdBy: v.id("users"),
  })
    .index("by_published", ["isPublished"])
    .index("by_welcome", ["isWelcome", "isPublished"])
    .index("by_creator", ["createdBy"])
    .searchIndex("search_videos", {
      searchField: "title",
      filterFields: ["isPublished"],
    }),

  /**
   * VideoTags — relação M:N entre vídeos e tags.
   * Usado também para vídeos relacionados (mesma tag, automático — decisão 7.A).
   */
  videoTags: defineTable({
    videoId: v.id("videos"),
    tagId: v.id("tags"),
  })
    .index("by_video", ["videoId"])
    .index("by_tag", ["tagId"])
    .index("by_video_tag", ["videoId", "tagId"]),

  /**
   * Questions — Q&A por vídeo. One-shot (decisão 8A.i): cliente pergunta, admin/editor responde, fecha.
   * Conteúdo Tiptap guardado como JSON serializado (string) — flexibilidade total para schema Tiptap.
   */
  questions: defineTable({
    /**
     * `videoId` opcional — quando indefinido é uma "dúvida geral"
     * (não está ligada a um vídeo específico). Útil para perguntas
     * que aparecem na home.
     */
    videoId: v.optional(v.id("videos")),
    askedBy: v.id("users"),
    questionContent: v.string(),

    answeredBy: v.optional(v.id("users")),
    answerContent: v.optional(v.string()),
    answeredAt: v.optional(v.number()),

    status: v.union(
      v.literal("open"),
      v.literal("answered"),
      v.literal("resolved"),
    ),
  })
    .index("by_video", ["videoId"])
    .index("by_user", ["askedBy"])
    .index("by_status", ["status"])
    .index("by_video_status", ["videoId", "status"]),

  /**
   * Question attachments — screenshots em dúvidas (decisão 10B.i).
   * Armazenado em Convex File Storage; isAnswer distingue se foi anexo da pergunta ou da resposta.
   */
  questionAttachments: defineTable({
    questionId: v.id("questions"),
    storageId: v.id("_storage"),
    filename: v.string(),
    contentType: v.string(),
    size: v.number(),
    isAnswer: v.boolean(),
    uploadedBy: v.id("users"),
  }).index("by_question", ["questionId"]),

  /**
   * Video views — tracking simples para analytics e "última visita".
   * Não é progresso forçado (decisão 4: catálogo plano sem sequência).
   */
  videoViews: defineTable({
    videoId: v.id("videos"),
    userId: v.id("users"),
    viewedAt: v.number(),
    progressSeconds: v.optional(v.number()),
  })
    .index("by_video", ["videoId"])
    .index("by_user", ["userId"])
    .index("by_video_user", ["videoId", "userId"]),

  /**
   * Settings — configurações globais (logo, vídeos em destaque, etc.).
   * Key/value flexível para evitar migrações cada vez que a Inês adiciona uma config.
   */
  settings: defineTable({
    key: v.string(),
    value: v.any(),
    updatedBy: v.optional(v.id("users")),
    updatedAt: v.number(),
  }).index("by_key", ["key"]),
});
