"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { ArrowLeft, MessageCircle } from "lucide-react";

import { BunnyPlayer } from "@/components/bunny-player";
import { VideoCard } from "@/components/video-card";
import { QuestionThread } from "@/components/question-thread";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export function VideoPlayerView({ videoId }: { videoId: Id<"videos"> }) {
  const video = useQuery(api.videos.getById, { videoId });
  const related = useQuery(api.videos.listRelated, { videoId, limit: 4 });
  const counts = useQuery(api.questions.countByVideo, { videoId });
  const markView = useMutation(api.videos.markView);

  useEffect(() => {
    if (video) {
      markView({ videoId }).catch(() => {
        // ignore — view tracking não é crítico
      });
    }
  }, [video, videoId, markView]);

  if (video === undefined) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 md:px-6 md:py-8 space-y-4">
        <Skeleton className="aspect-video w-full rounded-md" />
        <Skeleton className="h-8 w-2/3" />
      </div>
    );
  }

  if (video === null) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-20 text-center">
        <h1 className="font-display text-3xl uppercase tracking-tight">
          Vídeo não encontrado
        </h1>
        <Link
          href="/app"
          className="mt-4 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Voltar à biblioteca
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 md:px-6 md:py-8">
      <Link
        href="/app"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Voltar
      </Link>

      <div className="mt-4">
        <BunnyPlayer
          libraryId={video.bunnyLibraryId}
          videoId={video.bunnyVideoId}
        />
      </div>

      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl uppercase tracking-tight md:text-4xl">
            {video.title}
          </h1>
          {video.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {video.tags.map((tag) => (
                <Link key={tag._id} href={`/app/tag/${tag.slug}`}>
                  <Badge variant="outline" className="hover:bg-foreground hover:text-background transition">
                    {tag.name}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <Tabs defaultValue="description" className="mt-8">
        <TabsList>
          <TabsTrigger value="description">Descrição</TabsTrigger>
          <TabsTrigger value="questions">
            <MessageCircle className="size-4 mr-1" />
            Dúvidas
            {counts && counts.open + counts.answered > 0 && (
              <span className="ml-2 rounded-full bg-foreground px-1.5 py-0.5 text-[10px] leading-none text-background">
                {counts.open + counts.answered}
              </span>
            )}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="description" className="mt-4">
          {video.description ? (
            <p className="whitespace-pre-line text-foreground/80 leading-relaxed">
              {video.description}
            </p>
          ) : (
            <p className="text-muted-foreground">Sem descrição.</p>
          )}
        </TabsContent>
        <TabsContent value="questions" className="mt-4">
          <QuestionThread videoId={videoId} canAsk />
        </TabsContent>
      </Tabs>

      {/* Related */}
      {related && related.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-2xl uppercase tracking-tight">
            Vídeos relacionados
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((v) => (
              <VideoCard key={v._id} video={v} showTags={false} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
