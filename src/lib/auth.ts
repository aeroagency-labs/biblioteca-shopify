import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export type Role = "admin" | "client";

/**
 * Lê o role do session claim. Default: "client".
 * O role vive em Clerk public metadata (`metadata.role`) e é incluído no JWT.
 */
export async function getRole(): Promise<Role> {
  const { sessionClaims } = await auth();
  const raw = (sessionClaims?.metadata as { role?: string } | undefined)?.role;
  if (raw === "admin") return "admin";
  return "client";
}

/**
 * Lê o nome de marca do cliente do session claim.
 * Vem de `public_metadata.brandName` (gravado no convite). `null` para
 * admins ou clientes sem marca definida.
 */
export async function getBrandName(): Promise<string | null> {
  const { sessionClaims } = await auth();
  const raw = (sessionClaims?.metadata as { brandName?: string } | undefined)
    ?.brandName;
  if (typeof raw === "string" && raw.trim()) return raw.trim();
  return null;
}

/**
 * Garante que há sessão. Se não houver, redirect para sign-in.
 * Usar em server components / actions de páginas protegidas.
 */
export async function requireUser() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");
  return userId;
}

/**
 * Garante que o caller é admin (acesso a /admin).
 */
export async function requireAdmin() {
  const userId = await requireUser();
  const role = await getRole();
  if (role !== "admin") {
    redirect("/app");
  }
  return userId;
}

/**
 * Útil em UI: nome a mostrar para o utilizador autenticado.
 */
export async function getDisplayName(): Promise<string | null> {
  const user = await currentUser();
  if (!user) return null;
  if (user.firstName || user.lastName) {
    return [user.firstName, user.lastName].filter(Boolean).join(" ");
  }
  return user.username ?? user.emailAddresses[0]?.emailAddress ?? null;
}
