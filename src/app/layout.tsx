import type { Metadata } from "next";
import { Anton, Poppins } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const anton = Anton({
  variable: "--font-anton",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://biblioteca-shopify.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Biblioteca Shopify — Inês Morais",
    template: "%s · Biblioteca Shopify",
  },
  description:
    "Plataforma exclusiva de formação contínua Shopify para clientes da Inês Morais. Vídeos curtos e práticos sobre produtos, banners, apps, pagamentos. Dúvidas respondidas em direto.",
  keywords: [
    "Shopify",
    "formação Shopify",
    "Shopify Portugal",
    "Inês Morais",
    "Shopify Partner",
    "loja online",
    "ecommerce formação",
    "backoffice Shopify",
  ],
  authors: [{ name: "Inês Morais", url: "https://inesmorais.com" }],
  creator: "Inês Morais",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "pt_PT",
    url: SITE_URL,
    siteName: "Biblioteca Shopify",
    title: "Biblioteca Shopify — Inês Morais",
    description:
      "Plataforma exclusiva de formação Shopify para clientes da Inês Morais. Vídeos curtos, dúvidas em direto.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Biblioteca Shopify — Inês Morais",
    description:
      "Formação Shopify para donos de lojas online. Conteúdo curto, prático, com a Inês Morais a responder.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-PT"
      className={`${anton.variable} ${poppins.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
