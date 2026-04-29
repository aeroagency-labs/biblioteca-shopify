import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

/**
 * Next.js 16 proxy (antigo middleware).
 * - `/app/*` e `/admin/*` exigem login.
 * - `/admin/*` exige role admin OU editor (verificação granular feita server-side).
 *
 * O role vem do JWT claim `metadata.role` (configurar no Clerk JWT template).
 */
const isProtectedRoute = createRouteMatcher(["/app(.*)", "/admin(.*)"]);
const isAdminRoute = createRouteMatcher(["/admin(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (!isProtectedRoute(req)) return;

  const { userId, sessionClaims, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn();

  if (isAdminRoute(req)) {
    const role = (
      sessionClaims?.metadata as { role?: string } | undefined
    )?.role;

    if (role !== "admin" && role !== "editor") {
      return Response.redirect(new URL("/app", req.url));
    }
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
