"use client";

import { useState } from "react";
import { useAction } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { Plus, RefreshCw, ExternalLink, Check } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

type LibraryVideo = {
  guid: string;
  title: string;
  dateUploaded: string;
  length: number;
  status: number;
  statusLabel: string;
  thumbnailUrl: string | null;
  width: number | null;
  height: number | null;
  views: number | null;
  alreadyImported: boolean;
};

type Props = {
  onPick: (video: { bunnyVideoId: string; title: string; thumbnailUrl: string | null }) => void;
};

/**
 * Lista vídeos da Bunny library. Carrega lazily — chama API externa,
 * por isso é uma action e não query reactiva.
 */
export function BunnyPicker({ onPick }: Props) {
  const list = useAction(api.bunny.listLibraryVideos);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<LibraryVideo[] | null>(null);
  const [libraryId, setLibraryId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await list({});
      setItems(res.items);
      setLibraryId(res.libraryId);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao carregar Bunny");
    } finally {
      setLoading(false);
    }
  }

  // Filtra: mostra só "Pronto" + não-importados por default
  const visible = items
    ? showAll
      ? items
      : items.filter((v) => v.status === 4 && !v.alreadyImported)
    : null;

  return (
    <section className="rounded-md border-2 border-ink/15 bg-card p-5 shadow-brutal-sm">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg uppercase tracking-tight">
            Vídeos no Bunny
          </h2>
          <p className="text-xs text-muted-foreground">
            Liga directamente à library{libraryId ? ` (${libraryId})` : ""} —
            adiciona à biblioteca com 1 clique.
          </p>
        </div>
        <div className="flex gap-2">
          {items && (
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={showAll}
                onChange={(e) => setShowAll(e.target.checked)}
                className="size-3.5"
              />
              Mostrar todos
            </label>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={load}
            disabled={loading}
          >
            <RefreshCw
              className={"size-3.5 mr-1 " + (loading ? "animate-spin" : "")}
            />
            {items === null ? "Carregar" : "Recarregar"}
          </Button>
        </div>
      </header>

      <div className="mt-4">
        {items === null && !loading && (
          <p className="text-sm text-muted-foreground">
            Carrega para ver os vídeos disponíveis no Bunny.
          </p>
        )}
        {loading && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="aspect-video w-full" />
            ))}
          </div>
        )}
        {visible && visible.length === 0 && (
          <div className="rounded-md border-2 border-dashed border-ink/20 bg-muted/30 p-8 text-center text-sm text-muted-foreground">
            {items && items.length === 0
              ? "Sem vídeos no Bunny ainda. Faz upload no painel Bunny primeiro."
              : "Sem vídeos prontos para adicionar (todos já importados ou ainda a processar)."}
          </div>
        )}
        {visible && visible.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((v) => (
              <BunnyCard key={v.guid} video={v} onPick={onPick} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function BunnyCard({
  video,
  onPick,
}: {
  video: LibraryVideo;
  onPick: Props["onPick"];
}) {
  const minutes = Math.floor(video.length / 60);
  const seconds = video.length % 60;
  const duration = `${minutes}:${seconds.toString().padStart(2, "0")}`;

  return (
    <div className="rounded-md border-2 border-ink/15 bg-background overflow-hidden">
      <div className="relative aspect-video bg-muted">
        {video.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={video.thumbnailUrl}
            alt=""
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-xs text-muted-foreground">
            sem thumbnail
          </div>
        )}
        <span className="absolute bottom-1 right-1 rounded bg-foreground px-1.5 py-0.5 text-[10px] text-background">
          {duration}
        </span>
        {video.alreadyImported && (
          <span className="absolute left-1 top-1 inline-flex items-center gap-1 rounded bg-neon px-1.5 py-0.5 text-[10px] text-neon-foreground">
            <Check className="size-3" /> Importado
          </span>
        )}
        {video.status !== 4 && (
          <span className="absolute left-1 top-1 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
            {video.statusLabel}
          </span>
        )}
      </div>
      <div className="p-3">
        <p className="line-clamp-2 text-sm font-medium" title={video.title}>
          {video.title}
        </p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] text-muted-foreground truncate">
            {video.guid.slice(0, 8)}…
          </span>
          {video.alreadyImported ? (
            <Button size="sm" variant="ghost" disabled className="text-xs">
              <ExternalLink className="size-3 mr-1" /> Já adicionado
            </Button>
          ) : video.status !== 4 ? (
            <Button size="sm" variant="ghost" disabled className="text-xs">
              {video.statusLabel}
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={() =>
                onPick({
                  bunnyVideoId: video.guid,
                  title: video.title,
                  thumbnailUrl: video.thumbnailUrl,
                })
              }
              className="text-xs"
            >
              <Plus className="size-3 mr-1" /> Adicionar
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
