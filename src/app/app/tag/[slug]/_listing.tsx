"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { ArrowLeft } from "lucide-react";
import { VideoCard } from "@/components/video-card";
import { Skeleton } from "@/components/ui/skeleton";

export function TagListing({ slug }: { slug: string }) {
  const tag = useQuery(api.tags.getBySlug, { slug });
  const videos = useQuery(
    api.videos.listByTag,
    tag ? { tagId: tag._id } : "skip",
  );

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <Link
        href="/app"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Voltar
      </Link>

      {tag === undefined ? (
        <Skeleton className="mt-4 h-12 w-1/2" />
      ) : tag === null ? (
        <div className="mt-12 text-center">
          <h1 className="font-display text-3xl uppercase tracking-tight">
            Categoria não encontrada
          </h1>
          <p className="mt-2 text-muted-foreground">
            Esta categoria não existe ou foi eliminada.
          </p>
        </div>
      ) : (
        <>
          <h1 className="mt-4 font-display text-5xl uppercase tracking-tight">
            {tag.name}
          </h1>
          <p className="mt-2 text-foreground/70">
            {videos === undefined
              ? "A carregar…"
              : `${videos.length} vídeo${videos.length === 1 ? "" : "s"}`}
          </p>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {videos === undefined ? (
              Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="aspect-[4/3] rounded-md" />
              ))
            ) : videos.length === 0 ? (
              <p className="col-span-full text-muted-foreground">
                Sem vídeos nesta categoria ainda.
              </p>
            ) : (
              videos.map((video) => (
                <VideoCard key={video._id} video={video} showTags={false} />
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
