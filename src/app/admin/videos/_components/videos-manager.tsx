"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import type { Doc } from "../../../../../convex/_generated/dataModel";
import { useState } from "react";
import Image from "next/image";
import { Plus, Pencil, Trash2, Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { VideoFormDialog } from "./video-form-dialog";
import { DeleteVideoDialog } from "./delete-video-dialog";
import { BunnyPicker } from "./bunny-picker";

type VideoWithTags = Doc<"videos"> & { tags: Doc<"tags">[] };

type Prefilled = {
  bunnyVideoId?: string;
  title?: string;
  thumbnailUrl?: string;
};

export function VideosManager() {
  const videos = useQuery(api.videos.list, { onlyPublished: false });
  const tags = useQuery(api.tags.list);

  const [creating, setCreating] = useState(false);
  const [prefilled, setPrefilled] = useState<Prefilled | undefined>(undefined);
  const [editing, setEditing] = useState<VideoWithTags | null>(null);
  const [deleting, setDeleting] = useState<VideoWithTags | null>(null);

  function startCreate(prefill?: Prefilled) {
    setPrefilled(prefill);
    setCreating(true);
  }

  return (
    <div className="mt-8 space-y-6">
      <BunnyPicker
        onPick={(picked) =>
          startCreate({
            bunnyVideoId: picked.bunnyVideoId,
            title: picked.title,
            thumbnailUrl: picked.thumbnailUrl ?? undefined,
          })
        }
        onEdit={(video) => setEditing(video)}
      />

      <div className="flex justify-end">
        <Button
          onClick={() => startCreate()}
          className="rounded-md bg-foreground text-background shadow-brutal-sm hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition"
        >
          <Plus className="size-4" /> Novo vídeo (manual)
        </Button>
      </div>

      <div className="rounded-md border-2 border-ink/15 bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-32">Thumbnail</TableHead>
              <TableHead>Título</TableHead>
              <TableHead>Tags</TableHead>
              <TableHead className="w-24">Estado</TableHead>
              <TableHead className="w-24 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {videos === undefined ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-12">
                  A carregar…
                </TableCell>
              </TableRow>
            ) : videos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-12">
                  Sem vídeos ainda. Cria o primeiro →
                </TableCell>
              </TableRow>
            ) : (
              videos.map((video) => (
                <TableRow key={video._id}>
                  <TableCell>
                    {video.thumbnailUrl ? (
                      <div className="relative aspect-video w-28 overflow-hidden rounded border border-ink/15">
                        <Image
                          src={video.thumbnailUrl}
                          alt=""
                          fill
                          sizes="112px"
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                    ) : (
                      <div className="aspect-video w-28 rounded border-2 border-dashed border-ink/15 bg-muted" />
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{video.title}</div>
                    {video.isWelcome && (
                      <Badge className="mt-1 bg-neon text-neon-foreground">
                        <Star className="size-3 fill-current" /> Boas-vindas
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {video.tags.map((tag) => (
                        <Badge key={tag._id} variant="outline">
                          {tag.name}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={video.isPublished ? "default" : "secondary"}>
                      {video.isPublished ? "Publicado" : "Rascunho"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setEditing(video)}
                        aria-label={`Editar ${video.title}`}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeleting(video)}
                        aria-label={`Apagar ${video.title}`}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <VideoFormDialog
        open={creating}
        onOpenChange={(open) => {
          setCreating(open);
          if (!open) setPrefilled(undefined);
        }}
        mode="create"
        prefilled={prefilled}
        availableTags={tags ?? []}
      />
      <VideoFormDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        mode="edit"
        video={editing}
        availableTags={tags ?? []}
      />
      <DeleteVideoDialog
        video={deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
      />
    </div>
  );
}
