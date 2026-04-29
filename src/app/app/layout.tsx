import Link from "next/link";
import { Search, User } from "lucide-react";

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b-2 border-ink/10 bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/app" className="font-display text-xl tracking-wide">
            BIBLIOTECA<span className="highlight-neon ml-1">SHOPIFY</span>
          </Link>
          <div className="flex flex-1 items-center justify-center px-8">
            <Link
              href="/app/search"
              className="flex w-full max-w-md items-center gap-2 rounded-md border-2 border-ink/15 bg-card px-4 py-2 text-sm text-muted-foreground transition hover:border-ink/30"
            >
              <Search className="size-4" />
              <span>Pesquisar vídeos…</span>
            </Link>
          </div>
          <Link
            href="/app/conta"
            className="flex size-10 items-center justify-center rounded-full border-2 border-ink/15 bg-card hover:border-ink/30"
          >
            <User className="size-4" />
          </Link>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
