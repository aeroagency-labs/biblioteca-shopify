"use client";

import { useAuth } from "@clerk/nextjs";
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
  const upsert = useMutation(api.users.upsertFromIdentity);

  useEffect(() => {
    if (!clerkLoaded || convexLoading || !isAuthenticated) return;
    upsert({}).catch((err) => {
      console.error("[sync-user] failed:", err);
    });
  }, [clerkLoaded, convexLoading, isAuthenticated, upsert]);

  return null;
}
