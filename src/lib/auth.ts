import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export type Role = "admin" | "editor" | "client";

/**
 * Lê o role do session claim. Default: "client".
 * O role vive em Clerk public metadata (`metadata.role`) e é incluído no JWT.
 */
export async function getRole(): Promise<Role> {
  const { sessionClaims } = await auth();
  const raw = (sessionClaims?.metadata as { role?: string } | undefined)?.role;
  if (raw === "admin" || raw === "editor") return raw;
  return "client";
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
 * Garante que o caller é admin OU editor (acesso a /admin).
 * Editor tem permissões reduzidas — verificação fina por feature.
 */
export async function requireStaff() {
  const userId = await requireUser();
  const role = await getRole();
  if (role !== "admin" && role !== "editor") {
    redirect("/app");
  }
  return { userId, role };
}

/**
 * Garante que o caller é admin (operações sensíveis: gestão de clientes, equipa, settings).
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
