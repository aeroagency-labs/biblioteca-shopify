/**
 * Convex auth config — Clerk JWT integration.
 * Set CLERK_JWT_ISSUER_DOMAIN in Convex dashboard once Clerk is configured.
 * https://docs.convex.dev/auth/clerk
 */
export default {
  providers: [
    {
      domain: process.env.CLERK_JWT_ISSUER_DOMAIN,
      applicationID: "convex",
    },
  ],
};
