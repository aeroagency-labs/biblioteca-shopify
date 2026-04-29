"use client";

import { useAuth } from "@clerk/nextjs";
import { useConvexAuth, useMutation } from "convex/react";
import { useEffect } from "react";

/**
 * Garante que o utilizador autenticado tem um registo na tabela `users` do Convex.
 * Corre uma vez por sessão, depois do Clerk + Convex auth estarem prontos.
 *
 * Nota: usa string-based reference para evitar dependência do `convex/_generated/api`,
 * que só fica disponível depois de `npx convex dev` correr a primeira vez.
 */
export function SyncUser() {
  const { isAuthenticated, isLoading: convexLoading } = useConvexAuth();
  const { isLoaded: clerkLoaded } = useAuth();

  // string reference: "users:upsertFromIdentity" → resolved at runtime
  const upsert = useMutation(
    "users:upsertFromIdentity" as unknown as Parameters<typeof useMutation>[0],
  );

  useEffect(() => {
    if (!clerkLoaded || convexLoading || !isAuthenticated) return;
    upsert({}).catch((err) => {
      console.error("[sync-user] failed:", err);
    });
  }, [clerkLoaded, convexLoading, isAuthenticated, upsert]);

  return null;
}
