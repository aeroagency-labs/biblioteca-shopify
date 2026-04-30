"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Play } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function ClientHome() {
  const welcome = useQuery(api.videos.getWelcome);
  const tags = useQuery(api.tags.list);

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      {/* Welcome video card */}
      <section className="rounded-lg border-2 border-ink bg-foreground p-8 text-background shadow-brutal-neon md:p-12">
        <p className="font-display text-xs uppercase tracking-[0.2em] text-neon">
          Começa por aqui
        </p>
        {welcome === undefined ? (
          <div className="mt-4 space-y-3">
            <Skeleton className="h-10 w-3/4 bg-background/20" />
            <Skeleton className="h-4 w-1/2 bg-background/20" />
          </div>
        ) : welcome === null ? (
          <>
            <h1 className="mt-4 font-display text-4xl uppercase tracking-tight md:text-5xl">
              Bem-vindo à tua biblioteca
            </h1>
            <p className="mt-3 max-w-xl text-background/80">
              A Inês ainda não publicou o vídeo de boas-vindas. Explora as
              categorias abaixo para ver o que está disponível.
            </p>
          </>
        ) : (
          <>
            <h1 className="mt-4 font-display text-4xl uppercase tracking-tight md:text-5xl">
              {welcome.title}
            </h1>
            <p className="mt-3 max-w-xl text-background/80">
              {welcome.description.slice(0, 180)}
              {welcome.description.length > 180 ? "…" : ""}
            </p>
            <Link
              href={`/app/video/${welcome._id}`}
              className="mt-6 inline-flex items-center gap-2 rounded-md bg-neon px-5 py-3 font-medium text-ink transition hover:translate-x-[1px] hover:translate-y-[1px]"
            >
              <Play className="size-4 fill-ink" />
              Ver agora
            </Link>
          </>
        )}
      </section>

      {/* Categories */}
      <section className="mt-16">
        <h2 className="font-display text-3xl uppercase tracking-tight">
          Categorias
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {tags === undefined ? (
            Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-md" />
            ))
          ) : tags.length === 0 ? (
            <p className="col-span-full text-muted-foreground">
              A Inês ainda não criou categorias.
            </p>
          ) : (
            tags.map((tag) => (
              <Link
                key={tag._id}
                href={`/app/tag/${tag.slug}`}
                className="group rounded-md border-2 border-ink/15 bg-card p-6 shadow-brutal-sm transition hover:-translate-y-0.5 hover:shadow-brutal"
              >
                <h3
                  className="font-display text-xl uppercase tracking-tight"
                  style={tag.color ? { color: tag.color } : undefined}
                >
                  {tag.name}
                </h3>
                <p className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">
                  Ver vídeos →
                </p>
              </Link>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
