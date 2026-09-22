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

function readMetadataString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : undefined;
}

function readMetadataStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : undefined;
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

const invitationAwaitingActivation = v.object({
  kind: v.literal("invitation"),
  id: v.string(),
  emailAddress: v.string(),
  status: v.union(v.literal("pending"), v.literal("expired")),
  createdAt: v.number(),
  role: v.optional(v.string()),
  name: v.optional(v.string()),
  brandName: v.optional(v.string()),
  privateTagIds: v.optional(v.array(v.string())),
});

const accountAwaitingActivation = v.object({
  kind: v.literal("account"),
  id: v.string(),
  emailAddress: v.string(),
  status: v.literal("registered"),
  createdAt: v.number(),
  lastSignInAt: v.optional(v.number()),
  role: v.literal("client"),
  name: v.optional(v.string()),
  brandName: v.optional(v.string()),
  privateTagIds: v.optional(v.array(v.string())),
});

/**
 * Lista clientes que ainda não chegaram à tabela `users` do Convex:
 * - convites pendentes ou expirados;
 * - contas já criadas no Clerk que nunca chegaram a sincronizar no Convex.
 *
 * Esta segunda categoria fechava o buraco entre as antigas listas de
 * "pendentes" e "activos", deixando algumas contas impossíveis de apagar.
 */
export const listClientsAwaitingActivation = action({
  args: {},
  returns: v.array(
    v.union(invitationAwaitingActivation, accountAwaitingActivation),
  ),
  handler: async (ctx) => {
    await requireAdminViaQuery(ctx);

    const clerkClient = clerk();
    const [pending, expired, clerkUsers] = await Promise.all([
      clerkClient.invitations.getInvitationList({
        status: "pending",
        orderBy: "-created_at",
        limit: 500,
      }),
      clerkClient.invitations.getInvitationList({
        status: "expired",
        orderBy: "-created_at",
        limit: 500,
      }),
      clerkClient.users.getUserList({
        orderBy: "-created_at",
        limit: 500,
      }),
    ]);

    const convexClerkIds: string[] = await ctx.runQuery(
      internal.users.getExistingClerkIds,
      { clerkIds: clerkUsers.data.map((user) => user.id) },
    );

    const syncedClerkIds = new Set(convexClerkIds);
    const accounts = clerkUsers.data
      .filter(
        (user) =>
          user.publicMetadata?.role === "client" &&
          !syncedClerkIds.has(user.id),
      )
      .map((user) => {
        const primaryEmail = user.emailAddresses.find(
          (email) => email.id === user.primaryEmailAddressId,
        );
        const fallbackName = [user.firstName, user.lastName]
          .filter(Boolean)
          .join(" ");

        return {
          kind: "account" as const,
          id: user.id,
          emailAddress:
            primaryEmail?.emailAddress ??
            user.emailAddresses[0]?.emailAddress ??
            "Sem email",
          status: "registered" as const,
          createdAt: user.createdAt,
          lastSignInAt: user.lastSignInAt ?? undefined,
          role: "client" as const,
          name:
            readMetadataString(user.publicMetadata?.clientName) ??
            readMetadataString(fallbackName),
          brandName: readMetadataString(user.publicMetadata?.brandName),
          privateTagIds: readMetadataStringArray(
            user.publicMetadata?.privateTagIds,
          ),
        };
      });

    // Se já existe uma conta Clerk para o email, essa é a linha útil: permite
    // apagá-la. Convites antigos do mesmo email seriam apenas ruído duplicado.
    const accountEmails = new Set(
      accounts.map((account) => account.emailAddress.toLowerCase()),
    );
    const invitationByEmail = new Map<
      string,
      {
        kind: "invitation";
        id: string;
        emailAddress: string;
        status: "pending" | "expired";
        createdAt: number;
        role?: string;
        name?: string;
        brandName?: string;
        privateTagIds?: string[];
      }
    >();

    for (const invitation of [...pending.data, ...expired.data]) {
      const email = invitation.emailAddress.toLowerCase();
      if (accountEmails.has(email)) continue;

      const item = {
        kind: "invitation" as const,
        id: invitation.id,
        emailAddress: invitation.emailAddress,
        status: invitation.status as "pending" | "expired",
        createdAt: invitation.createdAt,
        role: readMetadataString(invitation.publicMetadata?.role),
        name: readMetadataString(invitation.publicMetadata?.clientName),
        brandName: readMetadataString(invitation.publicMetadata?.brandName),
        privateTagIds: readMetadataStringArray(
          invitation.publicMetadata?.privateTagIds,
        ),
      };
      const previous = invitationByEmail.get(email);

      if (
        !previous ||
        (item.status === "pending" && previous.status === "expired") ||
        (item.status === previous.status && item.createdAt > previous.createdAt)
      ) {
        invitationByEmail.set(email, item);
      }
    }

    return [...accounts, ...invitationByEmail.values()].sort(
      (a, b) => b.createdAt - a.createdAt,
    );
  },
});

/**
 * Apaga uma conta cliente que existe no Clerk mas ainda não foi sincronizada
 * para o Convex. Se entretanto tiver sido sincronizada, obriga o admin a usar
 * o fluxo normal de eliminação, que também limpa views e acessos privados.
 */
export const deleteUnactivatedClient = action({
  args: { clerkUserId: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const admin = await requireAdminViaQuery(ctx);

    if (args.clerkUserId === admin.clerkId) {
      throw new ConvexError("Não podes eliminar a tua própria conta.");
    }

    const existing = await ctx.runQuery(internal.users.getByClerkId, {
      clerkId: args.clerkUserId,
    });
    if (existing) {
      throw new ConvexError(
        "Este cliente já está activo. Recarrega a página e elimina-o na lista de activos.",
      );
    }

    const clerkClient = clerk();
    try {
      const target = await clerkClient.users.getUser(args.clerkUserId);
      if (target.publicMetadata?.role !== "client") {
        throw new ConvexError("A conta indicada não é uma conta de cliente.");
      }
      await clerkClient.users.deleteUser(args.clerkUserId);
    } catch (e) {
      if (e instanceof ConvexError) throw e;

      const status =
        (e as { status?: number }).status ??
        (e as { errors?: Array<{ code?: string }> }).errors?.[0]?.code;
      const notFound = status === 404 || status === "resource_not_found";
      if (!notFound) {
        const message =
          (e as { errors?: Array<{ message?: string }> }).errors?.[0]
            ?.message ??
          (e instanceof Error ? e.message : "Erro ao eliminar no Clerk");
        throw new ConvexError(message);
      }
    }

    // A sincronização pode terminar entre a verificação acima e a chamada ao
    // Clerk. Se isso acontecer, completa também a limpeza no Convex para não
    // criar o órfão inverso (row activa sem conta de autenticação).
    const synchronizedDuringDeletion = await ctx.runQuery(
      internal.users.getByClerkId,
      { clerkId: args.clerkUserId },
    );
    if (synchronizedDuringDeletion) {
      await ctx.runMutation(internal.users.purge, {
        userId: synchronizedDuringDeletion._id,
      });
    }

    return null;
  },
});

/**
 * Revoga um convite não aceite (pendente ou expirado).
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
