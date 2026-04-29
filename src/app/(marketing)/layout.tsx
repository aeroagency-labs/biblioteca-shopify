import Link from "next/link";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b-2 border-ink/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="font-display text-2xl tracking-wide">
            BIBLIOTECA<span className="highlight-neon ml-1">SHOPIFY</span>
          </Link>
          <nav className="flex items-center gap-6 text-sm font-medium">
            <Link href="/sobre" className="hover:underline">
              Sobre
            </Link>
            <Link href="/faq" className="hover:underline">
              FAQ
            </Link>
            <Link
              href="/sign-in"
              className="rounded-md bg-foreground px-4 py-2 text-background shadow-brutal-sm transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none"
            >
              Entrar
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t-2 border-ink/10 py-8">
        <div className="mx-auto max-w-6xl px-6 text-sm text-muted-foreground">
          © {new Date().getFullYear()} Inês Morais · Shopify Partner & Web
          Design
        </div>
      </footer>
    </div>
  );
}
