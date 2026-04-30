"use client";

import { useEffect } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import type { Doc } from "../../../../../convex/_generated/dataModel";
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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

const schema = z.object({
  name: z.string().min(1, "Nome obrigatório").max(60),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Hex inválido (ex: #D9F23C)")
    .optional()
    .or(z.literal("")),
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

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", color: "" },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        name: tag?.name ?? "",
        color: tag?.color ?? "",
      });
    }
  }, [open, tag, form]);

  const onSubmit = async (data: FormData) => {
    try {
      const color = data.color === "" ? undefined : data.color;
      if (mode === "create") {
        await create({ name: data.name, color });
        toast.success("Categoria criada");
      } else if (tag) {
        await update({ tagId: tag._id, name: data.name, color });
        toast.success("Categoria actualizada");
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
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
