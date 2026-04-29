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

export const metadata: Metadata = {
  title: {
    default: "Biblioteca Shopify — Inês Morais",
    template: "%s · Biblioteca Shopify",
  },
  description:
    "Plataforma de formação Shopify para clientes da Inês Morais. Aprende a gerir a tua loja online ao teu ritmo.",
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
