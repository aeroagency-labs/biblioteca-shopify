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

type Props = {
  tag: Doc<"tags"> | null;
  onOpenChange: (open: boolean) => void;
};

export function DeleteTagDialog({ tag, onOpenChange }: Props) {
  const remove = useMutation(api.tags.remove);

  const onConfirm = async () => {
    if (!tag) return;
    try {
      await remove({ tagId: tag._id });
      toast.success("Categoria eliminada");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro a eliminar");
    }
  };

  return (
    <AlertDialog open={tag !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display uppercase tracking-tight">
            Eliminar “{tag?.name}”?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Os vídeos não são apagados, mas perdem esta tag.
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
