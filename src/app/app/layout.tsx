import Link from "next/link";
import { Search } from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import { getBrandName, requireUser } from "@/lib/auth";
import { NoticeBanner } from "@/components/notice-banner";

export default async function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireUser();
  const brandName = await getBrandName();

  return (
    <div className="flex min-h-screen flex-col">
      <NoticeBanner />
      <header className="sticky top-0 z-40 border-b-2 border-ink/10 bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link
            href="/app"
            className="font-display text-xl leading-none tracking-wide"
          >
            <span className="block">
              BIBLIOTECA<span className="highlight-neon ml-1">SHOPIFY</span>
            </span>
            {brandName ? (
              <span className="mt-1 block text-sm font-normal normal-case tracking-normal text-muted-foreground">
                da {brandName}
              </span>
            ) : null}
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
          <div className="flex items-center gap-2">
            <UserButton
              appearance={{
                elements: {
                  avatarBox:
                    "size-10 border-2 border-ink/15 hover:border-ink/30 transition",
                },
              }}
            />
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
