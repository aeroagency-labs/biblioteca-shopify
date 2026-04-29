import Link from "next/link";
import { Play } from "lucide-react";

const PLACEHOLDER_TAGS = [
  { slug: "produtos", name: "Produtos", count: 8 },
  { slug: "colecoes", name: "Coleções", count: 5 },
  { slug: "banners", name: "Banners & Visual", count: 6 },
  { slug: "apps", name: "Apps & Integrações", count: 9 },
  { slug: "pagamentos", name: "Pagamentos", count: 4 },
  { slug: "envios", name: "Envios", count: 3 },
  { slug: "seo", name: "SEO", count: 7 },
  { slug: "checkout", name: "Checkout", count: 4 },
];

export default function ClientHomePage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      {/* Welcome video card */}
      <section className="rounded-lg border-2 border-ink bg-foreground p-8 text-background shadow-brutal-neon md:p-12">
        <p className="font-display text-xs uppercase tracking-[0.2em] text-neon">
          Começa por aqui
        </p>
        <h1 className="mt-4 font-display text-4xl uppercase tracking-tight md:text-5xl">
          Bem-vindo à tua biblioteca
        </h1>
        <p className="mt-3 max-w-xl text-background/80">
          Vídeo de boas-vindas da Inês — 2 min para perceber como tirar o
          máximo desta plataforma.
        </p>
        <button className="mt-6 inline-flex items-center gap-2 rounded-md bg-neon px-5 py-3 font-medium text-ink transition hover:translate-x-[1px] hover:translate-y-[1px]">
          <Play className="size-4 fill-ink" />
          Ver agora
        </button>
      </section>

      {/* Categories */}
      <section className="mt-16">
        <h2 className="font-display text-3xl uppercase tracking-tight">
          Categorias
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {PLACEHOLDER_TAGS.map((tag) => (
            <Link
              key={tag.slug}
              href={`/app/tag/${tag.slug}`}
              className="group rounded-md border-2 border-ink/15 bg-card p-6 shadow-brutal-sm transition hover:-translate-y-0.5 hover:shadow-brutal"
            >
              <h3 className="font-display text-xl uppercase tracking-tight">
                {tag.name}
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {tag.count} vídeos
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
