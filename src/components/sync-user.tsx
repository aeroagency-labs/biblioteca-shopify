"use client";

import { useAuth, useUser } from "@clerk/nextjs";
import { useConvexAuth, useMutation } from "convex/react";
import { useEffect } from "react";
import { api } from "../../convex/_generated/api";

/**
 * Garante que o utilizador autenticado tem um registo na tabela `users` do Convex.
 * Corre uma vez por sessão, depois do Clerk + Convex auth estarem prontos.
 */
export function SyncUser() {
  const { isAuthenticated, isLoading: convexLoading } = useConvexAuth();
  const { isLoaded: clerkLoaded } = useAuth();
  const { user } = useUser();
  const upsert = useMutation(api.users.upsertFromIdentity);

  useEffect(() => {
    if (!clerkLoaded || convexLoading || !isAuthenticated) return;
    upsert({}).catch((err) => {
      console.error("[sync-user] failed:", err);
    });
  }, [clerkLoaded, convexLoading, isAuthenticated, upsert]);

  // Preenche `firstName`/`lastName` no Clerk a partir de `clientName` (vem do
  // convite via public_metadata) para o <UserButton> mostrar o nome do cliente
  // em vez do email. Só corre se o user ainda não tiver nome definido — assim
  // não sobrescreve alterações feitas pelo próprio.
  useEffect(() => {
    if (!user) return;
    if (user.firstName || user.lastName) return;
    const clientName = user.publicMetadata?.clientName;
    if (typeof clientName !== "string" || !clientName.trim()) return;

    const parts = clientName.trim().split(/\s+/);
    const update: { firstName: string; lastName?: string } = {
      firstName: parts[0],
    };
    if (parts.length > 1) update.lastName = parts.slice(1).join(" ");

    user.update(update).catch((err) => {
      console.error("[sync-user] name update failed:", err);
    });
  }, [user]);

  return null;
}
