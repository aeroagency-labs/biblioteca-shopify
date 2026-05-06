import Link from "next/link";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { auth } from "@clerk/nextjs/server";

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId } = await auth();
  const isAuthed = !!userId;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b-2 border-ink/10 bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="font-display text-2xl tracking-wide">
            BIBLIOTECA<span className="highlight-neon ml-1">SHOPIFY</span>
          </Link>
          <nav className="flex items-center gap-6 text-sm font-medium">
            <Link href="/sobre" className="hidden hover:underline sm:inline">
              Sobre
            </Link>
            <Link href="/faq" className="hidden hover:underline sm:inline">
              FAQ
            </Link>
            {isAuthed ? (
              <Link
                href="/app"
                className="inline-flex items-center gap-1.5 rounded-md bg-foreground px-4 py-2 text-background shadow-brutal-sm transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none"
              >
                Ir para a plataforma
                <ArrowRight className="size-4" />
              </Link>
            ) : (
              <Link
                href="/sign-in"
                className="rounded-md bg-foreground px-4 py-2 text-background shadow-brutal-sm transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none"
              >
                Entrar
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t-2 border-ink/10 bg-card">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Link
              href="/"
              className="font-display text-2xl tracking-wide"
            >
              BIBLIOTECA<span className="highlight-neon ml-1">SHOPIFY</span>
            </Link>
            <p className="mt-3 max-w-md text-sm text-muted-foreground">
              Plataforma exclusiva de formação Shopify para clientes da
              Inês Morais. Vídeos curtos. Dúvidas em direto.
            </p>
          </div>
          <div>
            <p className="font-display text-xs uppercase tracking-[0.2em] text-foreground">
              Plataforma
            </p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/sobre" className="hover:text-foreground">
                  Sobre
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-foreground">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/sign-in" className="hover:text-foreground">
                  Entrar
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="font-display text-xs uppercase tracking-[0.2em] text-foreground">
              Inês Morais
            </p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>
                <Link
                  href="https://inesmorais.com"
                  target="_blank"
                  className="inline-flex items-center gap-1 hover:text-foreground"
                >
                  Site
                  <ArrowUpRight className="size-3" />
                </Link>
              </li>
              <li>
                <Link
                  href="mailto:ines@inesmorais.com"
                  className="hover:text-foreground"
                >
                  Email
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t-2 border-ink/10">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4 text-xs text-muted-foreground">
            <span>
              © {new Date().getFullYear()} Inês Morais · Shopify Partner & Web Design
            </span>
            <span className="font-display tracking-wider uppercase">PT-PT</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
