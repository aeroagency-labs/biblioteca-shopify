"use node";

import { ConvexError, v } from "convex/values";
import { action, type ActionCtx } from "./_generated/server";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { createClerkClient } from "@clerk/backend";

/**
 * Acções (Node runtime) que tocam no Clerk Backend SDK.
 *
 * Necessitam `CLERK_SECRET_KEY` no env do Convex deployment:
 *   npx convex env set CLERK_SECRET_KEY sk_test_xxx
 *
 * Convex actions não têm `ctx.db` directo — fazem role check via
 * `ctx.runQuery(api.users.current)` (auth é propagada).
 */

function clerk() {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) {
    throw new Error(
      "CLERK_SECRET_KEY não definida no Convex deployment. Corre `npx convex env set CLERK_SECRET_KEY sk_test_xxx`.",
    );
  }
  return createClerkClient({ secretKey });
}

async function requireAdminViaQuery(ctx: ActionCtx) {
  const user = await ctx.runQuery(api.users.current);
  if (!user) throw new Error("Não autenticado");
  if (!user.isActive) throw new Error("Conta desactivada");
  if (user.role !== "admin") throw new Error("Apenas admin");
  return user;
}

async function validatePrivateTagIds(
  ctx: ActionCtx,
  tagIds: Id<"tags">[],
) {
  const uniqueTagIds = Array.from(new Set(tagIds));
  if (uniqueTagIds.length === 0) return uniqueTagIds;

  const tags = await ctx.runQuery(api.tags.list);
  const privateTagIds = new Set(
    tags.filter((tag) => tag.isPrivate).map((tag) => tag._id),
  );
  const invalidTagIds = uniqueTagIds.filter(
    (tagId) => !privateTagIds.has(tagId),
  );
  if (invalidTagIds.length > 0) {
    throw new ConvexError(
      "Só podes atribuir categorias privadas existentes ao cliente.",
    );
  }

  return uniqueTagIds;
}

/**
 * Convidar cliente (ou admin) por email. Clerk envia o email automaticamente
 * com link de aceitação.
 *
 * O role é gravado em `publicMetadata.role` — assim que o user aceita e faz
 * login, o JWT inclui o claim e o `upsertFromIdentity` cria a row com o role
 * correcto.
 */
export const invite = action({
  args: {
    email: v.string(),
    name: v.string(),
    brandName: v.string(),
    privateTagIds: v.optional(v.array(v.id("tags"))),
    role: v.optional(
      v.union(v.literal("client"), v.literal("admin")),
    ),
  },
  returns: v.object({
    invitationId: v.string(),
    status: v.string(),
    url: v.optional(v.string()),
  }),
  handler: async (ctx, args) => {
    await requireAdminViaQuery(ctx);

    const email = args.email.trim().toLowerCase();
    const name = args.name.trim();
    const brandName = args.brandName.trim();
    if (!email) throw new ConvexError("Email obrigatório.");
    if (!name) throw new ConvexError("Nome do cliente obrigatório.");
    if (!brandName) throw new ConvexError("Nome de marca obrigatório.");

    const role = args.role ?? "client";
    const privateTagIds = await validatePrivateTagIds(
      ctx,
      args.privateTagIds ?? [],
    );
    const rawSiteUrl = process.env.SITE_URL;
    if (!rawSiteUrl) {
      throw new ConvexError(
        "SITE_URL não definida no deployment Convex. Corre `npx convex env set SITE_URL https://<dominio>`.",
      );
    }
    const redirectUrl = `${rawSiteUrl.replace(/\/$/, "")}/sign-up`;

    try {
      const invitation = await clerk().invitations.createInvitation({
        emailAddress: email,
        redirectUrl,
        publicMetadata: {
          role,
          clientName: name,
          brandName,
          privateTagIds,
        },
        // Inês prefere link directo (decisão BRIEF: 1 conta por cliente).
        ignoreExisting: false,
      });

      return {
        invitationId: invitation.id,
        status: invitation.status,
        url: invitation.url ?? undefined,
      };
    } catch (e) {
      // Clerk lança erro com `errors[].code === "duplicate_record"` quando
      // já existe convite pendente ou utilizador com este email.
      const errors = (e as { errors?: Array<{ code?: string; message?: string }> })
        .errors;
      const first = errors?.[0];
      if (first?.code === "duplicate_record") {
        throw new ConvexError(
          "Já existe um convite pendente ou utilizador com este email. Revoga o convite antigo antes de reenviar.",
        );
      }
      const msg =
        first?.message ?? (e instanceof Error ? e.message : "Erro ao convidar");
      throw new ConvexError(msg);
    }
  },
});

/**
 * Elimina DEFINITIVAMENTE um cliente: apaga a conta no Clerk (para não voltar
 * a entrar nem ser recriada pelo `SyncUser`) e faz purge de toda a sua data no
 * Convex (views + acesso a categorias privadas + linha `users`).
 *
 * Irreversível. Bloqueia auto-eliminação (um admin não se apaga a si próprio).
 */
export const deleteClient = action({
  args: { userId: v.id("users") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const admin = await requireAdminViaQuery(ctx);

    if (args.userId === admin._id) {
      throw new ConvexError("Não podes eliminar a tua própria conta.");
    }

    const target = await ctx.runQuery(internal.users.getById, {
      userId: args.userId,
    });
    if (!target) throw new ConvexError("Cliente não encontrado.");

    // Apaga a conta no Clerk. Se já não existir (404), seguimos para limpar
    // o Convex à mesma — o objectivo é o estado final, não a operação.
    try {
      await clerk().users.deleteUser(target.clerkId);
    } catch (e) {
      const status =
        (e as { status?: number }).status ??
        (e as { errors?: Array<{ code?: string }> }).errors?.[0]?.code;
      const notFound = status === 404 || status === "resource_not_found";
      if (!notFound) {
        const msg =
          (e as { errors?: Array<{ message?: string }> }).errors?.[0]
            ?.message ??
          (e instanceof Error ? e.message : "Erro ao eliminar no Clerk");
        throw new ConvexError(msg);
      }
    }

    await ctx.runMutation(internal.users.purge, { userId: args.userId });
    return null;
  },
});

/**
 * Lista convites pendentes (não aceites e não revogados).
 */
export const listPendingInvitations = action({
  args: {},
  returns: v.array(
    v.object({
      id: v.string(),
      emailAddress: v.string(),
      status: v.string(),
      createdAt: v.number(),
      role: v.optional(v.string()),
      name: v.optional(v.string()),
      brandName: v.optional(v.string()),
      privateTagIds: v.optional(v.array(v.string())),
    }),
  ),
  handler: async (ctx) => {
    await requireAdminViaQuery(ctx);

    const result = await clerk().invitations.getInvitationList({
      status: "pending",
      limit: 100,
    });

    return result.data.map((inv) => ({
      id: inv.id,
      emailAddress: inv.emailAddress,
      status: inv.status,
      createdAt: inv.createdAt,
      role:
        typeof inv.publicMetadata?.role === "string"
          ? (inv.publicMetadata.role as string)
          : undefined,
      name:
        typeof inv.publicMetadata?.clientName === "string"
          ? (inv.publicMetadata.clientName as string)
          : undefined,
      brandName:
        typeof inv.publicMetadata?.brandName === "string"
          ? (inv.publicMetadata.brandName as string)
          : undefined,
      privateTagIds: Array.isArray(inv.publicMetadata?.privateTagIds)
        ? inv.publicMetadata.privateTagIds.filter(
            (tagId): tagId is string => typeof tagId === "string",
          )
        : undefined,
    }));
  },
});

/**
 * Revoga um convite ainda não aceite.
 */
export const revokeInvitation = action({
  args: { invitationId: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdminViaQuery(ctx);
    await clerk().invitations.revokeInvitation(args.invitationId);
    return null;
  },
});
