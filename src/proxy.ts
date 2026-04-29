// Next.js 16 renamed middleware → proxy. https://nextjs.org/docs/messages/middleware-to-proxy
//
// TODO(setup): Once Clerk env vars are configured, uncomment this and remove the no-op below.
//
// import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
//
// const isProtectedRoute = createRouteMatcher(["/app(.*)", "/admin(.*)"]);
// const isAdminRoute = createRouteMatcher(["/admin(.*)"]);
//
// export default clerkMiddleware(async (auth, req) => {
//   if (isProtectedRoute(req)) {
//     await auth.protect();
//   }
//   if (isAdminRoute(req)) {
//     const { sessionClaims } = await auth();
//     const role = (sessionClaims?.metadata as { role?: string } | undefined)?.role;
//     if (role !== "admin" && role !== "editor") {
//       return Response.redirect(new URL("/app", req.url));
//     }
//   }
// });

// No-op proxy for the scaffolding phase. Replace with the Clerk version above.
export default function proxy() {
  // intentionally empty
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
