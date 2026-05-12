"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { ArrowRight, MessageCircle, X } from "lucide-react";
import { BunnyPlayer } from "@/components/bunny-player";
import { QuestionThread } from "@/components/question-thread";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function ClientHome() {
  const welcome = useQuery(api.videos.getWelcome);
  const tags = useQuery(api.tags.list);
  const anchorRef = useRef<HTMLDivElement>(null);
  const [isPip, setIsPip] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!welcome) return;
    const handler = () => {
      const el = anchorRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setIsPip(rect.bottom < 80);
    };
    handler();
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, [welcome]);

  useEffect(() => {
    if (!isPip && dismissed) setDismissed(false);
  }, [isPip, dismissed]);

  const showPip = !!welcome && isPip && !dismissed;

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      {/* Welcome video card */}
      <section className="rounded-lg border-2 border-ink bg-foreground text-background shadow-brutal-neon overflow-hidden">
        <div className="px-6 pt-6 md:px-10 md:pt-10">
          <p className="font-display text-xs uppercase tracking-[0.2em] text-neon">
            Começa por aqui
          </p>
          {welcome === undefined ? (
            <div className="mt-3 space-y-3">
              <Skeleton className="h-10 w-3/4 bg-background/20" />
              <Skeleton className="h-4 w-1/2 bg-background/20" />
            </div>
          ) : welcome === null ? (
            <>
              <h1 className="mt-3 font-display text-3xl uppercase tracking-tight md:text-4xl">
                Bem-vindo à tua biblioteca
              </h1>
              <p className="mt-3 max-w-xl text-background/80">
                A Inês ainda não publicou o vídeo de boas-vindas. Explora as
                categorias abaixo para ver o que está disponível.
              </p>
              <div className="mt-6" />
            </>
          ) : (
            <h1 className="mt-3 font-display text-3xl uppercase tracking-tight md:text-4xl">
              {welcome.title}
            </h1>
          )}
        </div>

        {welcome && (
          <div className="px-6 pt-6 pb-6 md:px-10 md:pt-8 md:pb-10">
            <div ref={anchorRef} className="relative aspect-video w-full">
              <div
                className={cn(
                  "transition-shadow",
                  showPip
                    ? "fixed bottom-4 right-4 z-50 w-[260px] sm:w-[320px] md:w-[400px] shadow-brutal-neon"
                    : "absolute inset-0",
                )}
              >
                <BunnyPlayer
                  libraryId={welcome.bunnyLibraryId}
                  videoId={welcome.bunnyVideoId}
                />
                {showPip && (
                  <button
                    type="button"
                    onClick={() => setDismissed(true)}
                    className="absolute -top-2 -right-2 z-10 rounded-full border-2 border-ink bg-background p-1 text-ink shadow-brutal-sm transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none"
                    aria-label="Fechar mini-player"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
            </div>
            {welcome.description && (
              <p className="mt-5 max-w-3xl whitespace-pre-line text-background/80 leading-relaxed">
                {welcome.description}
              </p>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-4 text-sm">
              <Link
                href={`/app/video/${welcome._id}`}
                className="inline-flex items-center gap-1.5 rounded-md bg-neon px-4 py-2 font-medium text-ink transition hover:translate-x-[1px] hover:translate-y-[1px]"
              >
                Ver em ecrã cheio
                <ArrowRight className="size-3.5" />
              </Link>
              <Link
                href={`/app/video/${welcome._id}?tab=questions`}
                className="inline-flex items-center gap-1.5 text-background/80 hover:text-background underline-offset-4 hover:underline"
              >
                <MessageCircle className="size-3.5" />
                Tens dúvidas? Pergunta aqui.
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* General questions */}
      <section className="mt-16">
        <header className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-3xl uppercase tracking-tight">
            Dúvidas gerais
          </h2>
          <p className="text-xs text-muted-foreground">
            Não tens de associar a um vídeo específico.
          </p>
        </header>
        <div className="mt-6">
          <QuestionThread
            canAsk
            emptyHint="Tens uma pergunta sobre Shopify ou sobre a tua loja que não cabe num vídeo? Abre uma dúvida geral — a Inês ou a equipa respondem."
          />
        </div>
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
