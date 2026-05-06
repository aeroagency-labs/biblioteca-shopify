"use client";

import { useEffect } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import type { Doc, Id } from "../../../../../convex/_generated/dataModel";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";

type VideoWithTags = Doc<"videos"> & { tags: Doc<"tags">[] };

const schema = z.object({
  bunnyVideoId: z.string().min(1, "Bunny Video ID obrigatório"),
  bunnyLibraryId: z.string().min(1, "Library ID obrigatório"),
  title: z.string().min(1, "Título obrigatório").max(120),
  description: z.string().max(2000),
  thumbnailUrl: z
    .string()
    .url("URL inválido")
    .optional()
    .or(z.literal("")),
  tagIds: z.array(z.string()),
  isPublished: z.boolean(),
  isWelcome: z.boolean(),
});
type FormData = z.infer<typeof schema>;

const DEFAULT_LIBRARY_ID = process.env.NEXT_PUBLIC_BUNNY_LIBRARY_ID ?? "";

type Prefilled = {
  bunnyVideoId?: string;
  title?: string;
  thumbnailUrl?: string;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  video?: VideoWithTags | null;
  prefilled?: Prefilled;
  availableTags: Doc<"tags">[];
};

export function VideoFormDialog({
  open,
  onOpenChange,
  mode,
  video,
  prefilled,
  availableTags,
}: Props) {
  const create = useMutation(api.videos.create);
  const update = useMutation(api.videos.update);

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      bunnyVideoId: "",
      bunnyLibraryId: DEFAULT_LIBRARY_ID,
      title: "",
      description: "",
      thumbnailUrl: "",
      tagIds: [],
      isPublished: false,
      isWelcome: false,
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        bunnyVideoId: video?.bunnyVideoId ?? prefilled?.bunnyVideoId ?? "",
        bunnyLibraryId: video?.bunnyLibraryId ?? DEFAULT_LIBRARY_ID,
        title: video?.title ?? prefilled?.title ?? "",
        description: video?.description ?? "",
        thumbnailUrl: video?.thumbnailUrl ?? prefilled?.thumbnailUrl ?? "",
        tagIds: video?.tags.map((t) => t._id) ?? [],
        isPublished: video?.isPublished ?? false,
        isWelcome: video?.isWelcome ?? false,
      });
    }
  }, [open, video, prefilled, form]);

  const onSubmit = async (data: FormData) => {
    try {
      const tagIds = data.tagIds as Id<"tags">[];
      const thumbnailUrl =
        data.thumbnailUrl === "" ? undefined : data.thumbnailUrl;

      if (mode === "create") {
        await create({
          bunnyVideoId: data.bunnyVideoId,
          bunnyLibraryId: data.bunnyLibraryId,
          title: data.title,
          description: data.description,
          thumbnailUrl,
          tagIds,
          isPublished: data.isPublished,
          isWelcome: data.isWelcome,
        });
        toast.success("Vídeo criado");
      } else if (video) {
        await update({
          videoId: video._id,
          bunnyVideoId: data.bunnyVideoId,
          bunnyLibraryId: data.bunnyLibraryId,
          title: data.title,
          description: data.description,
          thumbnailUrl,
          tagIds,
          isPublished: data.isPublished,
          isWelcome: data.isWelcome,
        });
        toast.success("Vídeo actualizado");
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display uppercase tracking-tight">
            {mode === "create" ? "Novo vídeo" : "Editar vídeo"}
          </DialogTitle>
          <DialogDescription>
            Faz upload no painel Bunny.net e cola aqui o Video ID + thumbnail URL.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="bunnyVideoId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bunny Video ID</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="abc123-def4-..."
                        className="font-mono text-xs"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="bunnyLibraryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Library ID</FormLabel>
                    <FormControl>
                      <Input className="font-mono text-xs" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Título</FormLabel>
                  <FormControl>
                    <Input placeholder="Como adicionar produtos" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={4}
                      placeholder="Resumo do que ensinas neste vídeo…"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="thumbnailUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Thumbnail URL (opcional)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="https://vz-xxx.b-cdn.net/.../thumbnail.jpg"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Bunny gera thumbnail automaticamente — copia o URL do painel.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="tagIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tags</FormLabel>
                  <div className="grid grid-cols-2 gap-2 rounded-md border-2 border-ink/15 bg-card p-3">
                    {availableTags.length === 0 ? (
                      <p className="col-span-2 text-sm text-muted-foreground">
                        Sem tags. Cria categorias primeiro em /admin/tags.
                      </p>
                    ) : (
                      availableTags.map((tag) => {
                        const checked = field.value.includes(tag._id);
                        return (
                          <label
                            key={tag._id}
                            className="flex cursor-pointer items-center gap-2 rounded p-1 hover:bg-muted"
                          >
                            <Checkbox
                              checked={checked}
                              onCheckedChange={(c) => {
                                if (c) {
                                  field.onChange([...field.value, tag._id]);
                                } else {
                                  field.onChange(
                                    field.value.filter((id) => id !== tag._id),
                                  );
                                }
                              }}
                            />
                            <span className="text-sm">{tag.name}</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-3 pt-2">
              <FormField
                control={form.control}
                name="isPublished"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-md border-2 border-ink/15 bg-card p-4">
                    <div>
                      <FormLabel>Publicado</FormLabel>
                      <FormDescription>Visível para clientes</FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="isWelcome"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-md border-2 border-ink/15 bg-card p-4">
                    <div>
                      <FormLabel>Boas-vindas</FormLabel>
                      <FormDescription>
                        Card destacado na home
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {mode === "create" ? "Criar" : "Guardar"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
