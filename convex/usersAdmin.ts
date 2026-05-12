"use node";

import { ConvexError, v } from "convex/values";
import { action, type ActionCtx } from "./_generated/server";
import { api } from "./_generated/api";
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

/**
 * Convidar cliente (ou editor) por email. Clerk envia o email automaticamente
 * com link de aceitação.
 *
 * O role é gravado em `publicMetadata.role` — assim que o user aceita e faz
 * login, o JWT inclui o claim e o `upsertFromIdentity` cria a row com o role
 * correcto.
 */
export const invite = action({
  args: {
    email: v.string(),
    role: v.optional(
      v.union(
        v.literal("client"),
        v.literal("editor"),
        v.literal("admin"),
      ),
    ),
  },
  returns: v.object({
    invitationId: v.string(),
    status: v.string(),
    url: v.optional(v.string()),
  }),
  handler: async (ctx, args) => {
    await requireAdminViaQuery(ctx);

    const role = args.role ?? "client";
    const rawSiteUrl = process.env.SITE_URL;
    if (!rawSiteUrl) {
      throw new ConvexError(
        "SITE_URL não definida no deployment Convex. Corre `npx convex env set SITE_URL https://<dominio>`.",
      );
    }
    const redirectUrl = `${rawSiteUrl.replace(/\/$/, "")}/sign-up`;

    try {
      const invitation = await clerk().invitations.createInvitation({
        emailAddress: args.email,
        redirectUrl,
        publicMetadata: { role },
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
