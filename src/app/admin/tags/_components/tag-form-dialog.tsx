"use client";

import { useEffect } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import type { Doc, Id } from "../../../../../convex/_generated/dataModel";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Lock } from "lucide-react";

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
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";

const schema = z.object({
  name: z.string().min(1, "Nome obrigatório").max(60),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Hex inválido (ex: #D9F23C)")
    .optional()
    .or(z.literal("")),
  isPrivate: z.boolean(),
  allowedUserIds: z.array(z.string()),
});
type FormData = z.infer<typeof schema>;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  tag?: Doc<"tags"> | null;
};

export function TagFormDialog({ open, onOpenChange, mode, tag }: Props) {
  const create = useMutation(api.tags.create);
  const update = useMutation(api.tags.update);
  const clients = useQuery(api.users.listClientsWithActivity);

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      color: "",
      isPrivate: false,
      allowedUserIds: [],
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        name: tag?.name ?? "",
        color: tag?.color ?? "",
        isPrivate: tag?.isPrivate ?? false,
        allowedUserIds: (tag?.allowedUserIds ?? []) as string[],
      });
    }
  }, [open, tag, form]);

  const isPrivate = form.watch("isPrivate");

  const onSubmit = async (data: FormData) => {
    try {
      const color = data.color === "" ? undefined : data.color;
      const allowedUserIds = data.allowedUserIds as Id<"users">[];

      if (mode === "create") {
        await create({
          name: data.name,
          color,
          isPrivate: data.isPrivate,
          allowedUserIds: data.isPrivate ? allowedUserIds : undefined,
        });
        toast.success("Categoria criada");
      } else if (tag) {
        await update({
          tagId: tag._id,
          name: data.name,
          color,
          isPrivate: data.isPrivate,
          allowedUserIds: data.isPrivate ? allowedUserIds : [],
        });
        toast.success("Categoria actualizada");
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display uppercase tracking-tight">
            {mode === "create" ? "Nova categoria" : "Editar categoria"}
          </DialogTitle>
          <DialogDescription>
            O slug é gerado automaticamente do nome.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome</FormLabel>
                  <FormControl>
                    <Input placeholder="Produtos & Coleções" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="color"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cor (opcional)</FormLabel>
                  <FormControl>
                    <Input placeholder="#D9F23C" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isPrivate"
              render={({ field }) => (
                <FormItem className="flex items-start gap-3 rounded-md border-2 border-ink/15 bg-card p-4">
                  <Lock className="mt-1 size-4 shrink-0 text-muted-foreground" />
                  <div className="flex-1">
                    <FormLabel>Categoria privada</FormLabel>
                    <FormDescription>
                      Vídeos com esta tag só aparecem aos clientes
                      seleccionados abaixo. Útil para conteúdo personalizado a
                      uma loja específica.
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

            {isPrivate && (
              <FormField
                control={form.control}
                name="allowedUserIds"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Clientes com acesso</FormLabel>
                    <FormDescription>
                      Selecciona quem pode ver vídeos com esta tag.
                    </FormDescription>
                    <div className="max-h-64 overflow-y-auto rounded-md border-2 border-ink/15 bg-card p-3 space-y-1">
                      {clients === undefined ? (
                        <p className="text-sm text-muted-foreground">
                          A carregar clientes…
                        </p>
                      ) : clients.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          Sem clientes registados ainda. Convida em
                          /admin/clientes primeiro.
                        </p>
                      ) : (
                        clients.map((c) => {
                          const checked = field.value.includes(c._id);
                          return (
                            <label
                              key={c._id}
                              className="flex cursor-pointer items-center gap-2 rounded p-1 hover:bg-muted"
                            >
                              <Checkbox
                                checked={checked}
                                onCheckedChange={(state) => {
                                  if (state) {
                                    field.onChange([...field.value, c._id]);
                                  } else {
                                    field.onChange(
                                      field.value.filter((id) => id !== c._id),
                                    );
                                  }
                                }}
                              />
                              <span className="flex flex-col text-sm">
                                <span className="font-medium">
                                  {c.name ?? "—"}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {c.email}
                                  {!c.isActive ? " · desactivado" : ""}
                                </span>
                              </span>
                            </label>
                          );
                        })
                      )}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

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
