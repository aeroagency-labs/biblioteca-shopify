"use client";

import { useState } from "react";
import { useAction, useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import type { Doc } from "../../../../../convex/_generated/dataModel";
import { Plus, RefreshCw, Check, Pencil } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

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

type ConvexVideo = Doc<"videos"> & { tags: Doc<"tags">[] };

type Props = {
  onPick: (video: { bunnyVideoId: string; title: string; thumbnailUrl: string | null }) => void;
  onEdit: (video: ConvexVideo) => void;
};

/**
 * Lista vídeos da Bunny library + cruza reactivamente com a tabela `videos`
 * do Convex para mostrar estado actualizado (tags, publicado/rascunho)
 * sem ter de recarregar a Bunny API.
 */
export function BunnyPicker({ onPick, onEdit }: Props) {
  const list = useAction(api.bunny.listLibraryVideos);
  const importedVideos = useQuery(api.videos.list, { onlyPublished: false });

  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<LibraryVideo[] | null>(null);
  const [libraryId, setLibraryId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"todos" | "novos" | "importados">("novos");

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

  // Mapa reactivo dos vídeos já em Convex (por bunnyVideoId)
  const importedMap = new Map<string, ConvexVideo>();
  if (importedVideos) {
    for (const v of importedVideos) {
      importedMap.set(v.bunnyVideoId, v);
    }
  }

  // Cruza items Bunny com a tabela Convex em tempo real
  const enriched = items?.map((it) => ({
    ...it,
    convex: importedMap.get(it.guid) ?? null,
  }));

  const visible = enriched?.filter((it) => {
    if (filter === "todos") return true;
    if (filter === "novos") return it.status === 4 && !it.convex;
    if (filter === "importados") return !!it.convex;
    return true;
  });

  const counts = {
    novos: enriched?.filter((it) => it.status === 4 && !it.convex).length ?? 0,
    importados: enriched?.filter((it) => !!it.convex).length ?? 0,
    todos: enriched?.length ?? 0,
  };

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
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw
            className={"size-3.5 mr-1 " + (loading ? "animate-spin" : "")}
          />
          {items === null ? "Carregar" : "Recarregar Bunny"}
        </Button>
      </header>

      {items && (
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <FilterTab
            active={filter === "novos"}
            onClick={() => setFilter("novos")}
            label="Não adicionados"
            count={counts.novos}
          />
          <FilterTab
            active={filter === "importados"}
            onClick={() => setFilter("importados")}
            label="Já na biblioteca"
            count={counts.importados}
          />
          <FilterTab
            active={filter === "todos"}
            onClick={() => setFilter("todos")}
            label="Todos"
            count={counts.todos}
          />
        </div>
      )}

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
              ? "Sem vídeos no Bunny. Faz upload no painel Bunny primeiro."
              : filter === "novos"
                ? "Sem vídeos novos para adicionar — todos já estão na biblioteca."
                : filter === "importados"
                  ? "Ainda não importaste nenhum vídeo."
                  : "Sem vídeos a mostrar."}
          </div>
        )}
        {visible && visible.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((v) => (
              <BunnyCard
                key={v.guid}
                bunny={v}
                convex={v.convex}
                onPick={onPick}
                onEdit={onEdit}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function FilterTab({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "rounded-full border-2 px-3 py-1 transition " +
        (active
          ? "border-ink bg-foreground text-background"
          : "border-ink/15 hover:border-ink/30")
      }
    >
      {label}
      <span className={"ml-1.5 " + (active ? "text-background/70" : "text-muted-foreground")}>
        {count}
      </span>
    </button>
  );
}

function BunnyCard({
  bunny,
  convex,
  onPick,
  onEdit,
}: {
  bunny: LibraryVideo;
  convex: ConvexVideo | null;
  onPick: Props["onPick"];
  onEdit: Props["onEdit"];
}) {
  const minutes = Math.floor(bunny.length / 60);
  const seconds = bunny.length % 60;
  const duration = `${minutes}:${seconds.toString().padStart(2, "0")}`;

  const isImported = !!convex;
  const isReady = bunny.status === 4;

  return (
    <div className="rounded-md border-2 border-ink/15 bg-background overflow-hidden">
      <div className="relative aspect-video bg-muted">
        {bunny.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={bunny.thumbnailUrl}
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
        {isImported && (
          <span className="absolute left-1 top-1 inline-flex items-center gap-1 rounded bg-neon px-1.5 py-0.5 text-[10px] text-neon-foreground">
            <Check className="size-3" /> Importado
          </span>
        )}
        {!isImported && !isReady && (
          <span className="absolute left-1 top-1 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
            {bunny.statusLabel}
          </span>
        )}
      </div>
      <div className="p-3">
        <p className="line-clamp-2 text-sm font-medium" title={bunny.title}>
          {convex?.title ?? bunny.title}
        </p>

        {/* Estado actualizado vindo do Convex */}
        {isImported && convex && (
          <div className="mt-2 space-y-1.5">
            <div className="flex items-center gap-2 text-[11px]">
              <span
                className={
                  "inline-flex items-center rounded-full px-2 py-0.5 uppercase tracking-wider " +
                  (convex.isPublished
                    ? "bg-foreground text-background"
                    : "bg-muted text-muted-foreground")
                }
              >
                {convex.isPublished ? "Publicado" : "Rascunho"}
              </span>
              {convex.isWelcome && (
                <span className="inline-flex items-center rounded-full bg-neon px-2 py-0.5 text-[10px] uppercase tracking-wider text-neon-foreground">
                  ★ Boas-vindas
                </span>
              )}
            </div>
            {convex.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {convex.tags.map((t) => (
                  <Badge
                    key={t._id}
                    variant="outline"
                    className="text-[10px] px-1.5 py-0"
                  >
                    {t.name}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] text-muted-foreground truncate">
            {bunny.guid.slice(0, 8)}…
          </span>
          {isImported && convex ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onEdit(convex)}
              className="text-xs"
            >
              <Pencil className="size-3 mr-1" /> Editar
            </Button>
          ) : !isReady ? (
            <Button size="sm" variant="ghost" disabled className="text-xs">
              {bunny.statusLabel}
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={() =>
                onPick({
                  bunnyVideoId: bunny.guid,
                  title: bunny.title,
                  thumbnailUrl: bunny.thumbnailUrl,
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
