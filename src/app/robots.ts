import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://biblioteca-shopify.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Áreas privadas — não devem aparecer nos resultados nem ser
        // crawladas. Já são protegidas por Clerk middleware mas declaramos
        // explicitamente.
        disallow: ["/admin", "/admin/*", "/app", "/app/*", "/api"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
