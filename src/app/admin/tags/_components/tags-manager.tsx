"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import type { Doc } from "../../../../../convex/_generated/dataModel";
import { useState } from "react";
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, Lock } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TagFormDialog } from "./tag-form-dialog";
import { DeleteTagDialog } from "./delete-tag-dialog";

export function TagsManager() {
  const tags = useQuery(api.tags.list);
  const reorder = useMutation(api.tags.reorder);

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Doc<"tags"> | null>(null);
  const [deleting, setDeleting] = useState<Doc<"tags"> | null>(null);

  const move = async (index: number, dir: -1 | 1) => {
    if (!tags) return;
    const target = index + dir;
    if (target < 0 || target >= tags.length) return;
    const reordered = [...tags];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    try {
      await reorder({ tagIds: reordered.map((t) => t._id) });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro a reordenar");
    }
  };

  return (
    <div className="mt-8 space-y-4">
      <div className="flex justify-end">
        <Button
          onClick={() => setCreating(true)}
          className="rounded-md bg-foreground text-background shadow-brutal-sm hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition"
        >
          <Plus className="size-4" /> Nova categoria
        </Button>
      </div>

      <div className="rounded-md border-2 border-ink/15 bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">#</TableHead>
              <TableHead>Nome</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Cor</TableHead>
              <TableHead className="w-32 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tags === undefined ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-12">
                  A carregar…
                </TableCell>
              </TableRow>
            ) : tags.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-12">
                  Sem categorias ainda. Cria a primeira →
                </TableCell>
              </TableRow>
            ) : (
              tags.map((tag, index) => (
                <TableRow key={tag._id}>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {tag.order}
                  </TableCell>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <span>{tag.name}</span>
                      {tag.isPrivate && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full bg-foreground px-2 py-0.5 text-[10px] uppercase tracking-wider text-background"
                          title={`${tag.allowedUserIds?.length ?? 0} cliente(s) com acesso`}
                        >
                          <Lock className="size-2.5" />
                          Privada · {tag.allowedUserIds?.length ?? 0}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {tag.slug}
                  </TableCell>
                  <TableCell>
                    {tag.color && (
                      <div className="flex items-center gap-2">
                        <div
                          className="size-4 rounded border border-ink/20"
                          style={{ backgroundColor: tag.color }}
                        />
                        <span className="font-mono text-xs">{tag.color}</span>
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={index === 0}
                        onClick={() => move(index, -1)}
                        aria-label={`Subir ${tag.name}`}
                      >
                        <ArrowUp className="size-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={index === tags.length - 1}
                        onClick={() => move(index, 1)}
                        aria-label={`Descer ${tag.name}`}
                      >
                        <ArrowDown className="size-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setEditing(tag)}
                        aria-label={`Editar ${tag.name}`}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeleting(tag)}
                        aria-label={`Apagar ${tag.name}`}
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

      <TagFormDialog
        open={creating}
        onOpenChange={setCreating}
        mode="create"
      />
      <TagFormDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        mode="edit"
        tag={editing}
      />
      <DeleteTagDialog
        tag={deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
      />
    </div>
  );
}
