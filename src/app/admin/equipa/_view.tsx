"use client";

import { useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Mail, Plus, ShieldCheck, ShieldX, UserCog } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function TeamView() {
  const staff = useQuery(api.users.listStaff);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl uppercase tracking-tight">
          Membros
        </h2>
        <InviteEditorDialog />
      </div>

      {staff === undefined ? (
        <Skeleton className="h-40 w-full rounded-md" />
      ) : staff.length === 0 ? (
        <p className="rounded-md border-2 border-dashed border-ink/20 bg-muted/30 p-10 text-center text-sm text-muted-foreground">
          Sem membros — começa por convidar um editor.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border-2 border-ink/15 bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Membro</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="w-px" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {staff.map((u) => (
                <StaffRow
                  key={u._id}
                  user={{
                    _id: u._id as Id<"users">,
                    name: u.name ?? null,
                    email: u.email,
                    role: u.role as "admin" | "editor",
                    isActive: u.isActive,
                  }}
                />
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

function StaffRow({
  user,
}: {
  user: {
    _id: Id<"users">;
    name: string | null;
    email: string;
    role: "admin" | "editor";
    isActive: boolean;
  };
}) {
  const setRole = useMutation(api.users.setRole);
  const setActive = useMutation(api.users.setActive);

  return (
    <TableRow className={!user.isActive ? "opacity-60" : undefined}>
      <TableCell className="font-medium">
        <div className="flex flex-col">
          <span>{user.name ?? "—"}</span>
          <span className="text-xs text-muted-foreground">{user.email}</span>
        </div>
      </TableCell>
      <TableCell>
        <span
          className={
            user.role === "admin"
              ? "rounded-full bg-foreground px-2 py-0.5 text-[10px] uppercase tracking-wider text-background"
              : "rounded-full bg-neon px-2 py-0.5 text-[10px] uppercase tracking-wider text-neon-foreground"
          }
        >
          {user.role}
        </span>
      </TableCell>
      <TableCell>
        {user.isActive ? (
          <span className="text-xs text-foreground/80">Activo</span>
        ) : (
          <span className="text-xs text-muted-foreground">Desactivado</span>
        )}
      </TableCell>
      <TableCell>
        <div className="flex justify-end gap-1">
          {user.role === "editor" && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="sm" variant="ghost" title="Promover a admin">
                  <ShieldCheck className="size-3.5 mr-1" /> Admin
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Promover a admin?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Admin pode gerir vídeos, clientes, equipa e configurações.
                    Aplica-se imediatamente após o user fazer reload.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={async () => {
                      try {
                        await setRole({ userId: user._id, role: "admin" });
                        toast.success("Promoção registada");
                      } catch (e) {
                        toast.error(e instanceof Error ? e.message : "Erro");
                      }
                    }}
                  >
                    Promover
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          {user.role === "admin" && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-muted-foreground"
                  title="Despromover a editor"
                >
                  <UserCog className="size-3.5 mr-1" /> Editor
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Despromover a editor?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Perde acesso a /admin/clientes, /admin/equipa,
                    /admin/configuracoes e /admin/analytics. Mantém acesso a
                    /admin/duvidas para responder.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={async () => {
                      try {
                        await setRole({ userId: user._id, role: "editor" });
                        toast.success("Role alterado");
                      } catch (e) {
                        toast.error(e instanceof Error ? e.message : "Erro");
                      }
                    }}
                  >
                    Confirmar
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                size="sm"
                variant="ghost"
                className={
                  user.isActive ? "text-destructive" : "text-foreground/70"
                }
              >
                {user.isActive ? (
                  <>
                    <ShieldX className="size-3.5 mr-1" /> Desactivar
                  </>
                ) : (
                  <>
                    <ShieldCheck className="size-3.5 mr-1" /> Reactivar
                  </>
                )}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {user.isActive ? "Desactivar membro?" : "Reactivar membro?"}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  Pode ser revertido a qualquer altura. Histórico de respostas
                  é mantido.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={async () => {
                    try {
                      await setActive({
                        userId: user._id,
                        isActive: !user.isActive,
                      });
                      toast.success(
                        user.isActive ? "Membro desactivado" : "Membro reactivado",
                      );
                    } catch (e) {
                      toast.error(e instanceof Error ? e.message : "Erro");
                    }
                  }}
                >
                  Confirmar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </TableCell>
    </TableRow>
  );
}

const inviteSchema = z.object({
  email: z.string().email("Email inválido"),
});

function InviteEditorDialog() {
  const invite = useAction(api.usersAdmin.invite);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<z.infer<typeof inviteSchema>>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: z.infer<typeof inviteSchema>) {
    setSubmitting(true);
    try {
      await invite({ email: values.email, role: "editor" });
      toast.success("Convite enviado");
      form.reset({ email: "" });
      setOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao convidar");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="shadow-brutal-sm">
          <Plus className="size-4 mr-1" /> Convidar editor
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Convidar editor</DialogTitle>
          <DialogDescription>
            Editor pode responder a dúvidas, mas não tem acesso a clientes,
            vídeos ou settings. Ideal para apoio.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="editor@dominio.pt"
                      autoComplete="off"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={submitting}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={submitting}>
                <Mail className="size-4 mr-1" />
                {submitting ? "A enviar…" : "Enviar convite"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
