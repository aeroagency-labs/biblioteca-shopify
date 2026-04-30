"use client";

import { useMutation } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import type { Doc } from "../../../../../convex/_generated/dataModel";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type VideoWithTags = Doc<"videos"> & { tags: Doc<"tags">[] };

type Props = {
  video: VideoWithTags | null;
  onOpenChange: (open: boolean) => void;
};

export function DeleteVideoDialog({ video, onOpenChange }: Props) {
  const remove = useMutation(api.videos.remove);

  const onConfirm = async () => {
    if (!video) return;
    try {
      await remove({ videoId: video._id });
      toast.success("Vídeo eliminado");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro a eliminar");
    }
  };

  return (
    <AlertDialog open={video !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display uppercase tracking-tight">
            Eliminar “{video?.title}”?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Apaga o registo no Convex (não toca no Bunny.net). Dúvidas, vistas e
            relações de tags também são removidas.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
