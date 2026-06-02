"use client";

import { useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  Lock,
  Mail,
  Plus,
  Trash2,
  UserMinus,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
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

export function ClientsAdminView() {
  const clients = useQuery(api.users.listClientsWithActivity);

  return (
    <div className="space-y-8">
      <PendingInvitations />

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-xl uppercase tracking-tight">
            Activos
          </h2>
          <InviteDialog />
        </div>

        {clients === undefined ? (
          <Skeleton className="h-40 w-full rounded-md" />
        ) : clients.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="overflow-x-auto rounded-md border-2 border-ink/15 bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cliente / marca</TableHead>
                  <TableHead>Última visita</TableHead>
                  <TableHead className="text-right">Vistas (30d)</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="w-px" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {clients.map((c) => (
                  <ClientRow key={c._id} client={c} />
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-md border-2 border-dashed border-ink/20 bg-muted/30 p-10 text-center text-muted-foreground">
      <UserPlus className="mx-auto size-8 mb-3" />
      <p className="font-medium">Sem clientes activos</p>
      <p className="mt-1 text-sm">Convida o primeiro cliente para começar.</p>
    </div>
  );
}

type ClientRowItem = NonNullable<
  ReturnType<typeof useQuery<typeof api.users.listClientsWithActivity>>
>[number];

function ClientRow({ client }: { client: ClientRowItem }) {
  const setActive = useMutation(api.users.setActive);
  const deleteClient = useAction(api.usersAdmin.deleteClient);
  const [deleting, setDeleting] = useState(false);

  const lastSeen = client.lastSeenAt
    ? formatRelative(client.lastSeenAt)
    : "Nunca";
  const displayName = client.brandName ?? client.name ?? "—";
  const details = client.name
    ? `${client.name} · ${client.email}`
    : client.email;

  return (
    <TableRow className={!client.isActive ? "opacity-60" : undefined}>
      <TableCell className="font-medium">
        <div className="flex flex-col">
          <span>{displayName}</span>
          <span className="text-xs text-muted-foreground">{details}</span>
        </div>
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="size-3.5" />
          {lastSeen}
        </span>
      </TableCell>
      <TableCell className="text-right tabular-nums">
        <span className="inline-flex items-center gap-1.5">
          <Eye className="size-3.5 text-muted-foreground" />
          {client.viewsLast30d}
          <span className="text-xs text-muted-foreground">
            / {client.totalViews}
          </span>
        </span>
      </TableCell>
      <TableCell>
        {client.isActive ? (
          <span className="rounded-full bg-foreground px-2 py-0.5 text-[10px] uppercase tracking-wider text-background">
            Activo
          </span>
        ) : (
          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
            Desactivado
          </span>
        )}
      </TableCell>
      <TableCell>
        <div className="flex items-center justify-end gap-1">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className={
                  client.isActive
                    ? "text-destructive"
                    : "text-foreground/70"
                }
              >
                {client.isActive ? (
                  <>
                    <UserMinus className="size-3.5 mr-1" />
                    Desactivar
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-3.5 mr-1" />
                    Reactivar
                  </>
                )}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {client.isActive ? "Desactivar acesso?" : "Reactivar acesso?"}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {client.isActive
                    ? "O cliente perde acesso à plataforma mas mantém histórico de vistas. Pode ser reactivado depois."
                    : "Voltas a dar acesso à plataforma. O cliente vê tudo o que viu antes."}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={async () => {
                    try {
                      await setActive({
                        userId: client._id as Id<"users">,
                        isActive: !client.isActive,
                      });
                      toast.success(
                        client.isActive ? "Cliente desactivado" : "Cliente reactivado",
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

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive"
                disabled={deleting}
                aria-label="Eliminar cliente"
              >
                <Trash2 className="size-3.5 mr-1" />
                {deleting ? "A eliminar…" : "Eliminar"}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Eliminar cliente?</AlertDialogTitle>
                <AlertDialogDescription>
                  Apaga <strong>definitivamente</strong> a conta de{" "}
                  {client.brandName ?? client.name ?? client.email} — login no
                  Clerk, histórico de vistas e acessos a categorias privadas.
                  Esta acção <strong>não pode ser revertida</strong>. Para
                  apenas suspender o acesso, usa antes &quot;Desactivar&quot;.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deleting}>
                  Cancelar
                </AlertDialogCancel>
                <AlertDialogAction
                  disabled={deleting}
                  className="bg-destructive text-white hover:bg-destructive/90"
                  onClick={async (e) => {
                    e.preventDefault();
                    setDeleting(true);
                    try {
                      await deleteClient({
                        userId: client._id as Id<"users">,
                      });
                      toast.success("Cliente eliminado");
                    } catch (err) {
                      toast.error(
                        err instanceof Error ? err.message : "Erro ao eliminar",
                      );
                      setDeleting(false);
                    }
                  }}
                >
                  Eliminar definitivamente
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
  name: z.string().trim().min(1, "Nome do cliente obrigatório").max(80),
  brandName: z.string().trim().min(1, "Nome de marca obrigatório").max(80),
  privateTagIds: z.array(z.string()),
});

function InviteDialog() {
  const invite = useAction(api.usersAdmin.invite);
  const tags = useQuery(api.tags.list);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastInviteUrl, setLastInviteUrl] = useState<string | null>(null);
  const privateTags = (tags ?? []).filter((tag) => tag.isPrivate);

  const form = useForm<z.infer<typeof inviteSchema>>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      email: "",
      name: "",
      brandName: "",
      privateTagIds: [],
    },
  });

  async function onSubmit(values: z.infer<typeof inviteSchema>) {
    setSubmitting(true);
    try {
      const result = await invite({
        email: values.email,
        name: values.name,
        brandName: values.brandName,
        privateTagIds: values.privateTagIds as Id<"tags">[],
      });
      toast.success("Convite enviado por email");
      setLastInviteUrl(result.url ?? null);
      form.reset({
        email: "",
        name: "",
        brandName: "",
        privateTagIds: [],
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao convidar");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setLastInviteUrl(null);
      }}
    >
      <DialogTrigger asChild>
        <Button className="shadow-brutal-sm">
          <Plus className="size-4 mr-1" />
          Convidar cliente
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Convidar cliente</DialogTitle>
          <DialogDescription>
            O cliente recebe um email com link de aceitação. Ao entrar pela
            primeira vez, é criado automaticamente o acesso.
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
                      placeholder="cliente@dominio.pt"
                      autoComplete="off"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome do cliente</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Inês Silva"
                      autoComplete="off"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="brandName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome de marca</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Loja da Inês"
                      autoComplete="off"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="privateTagIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Categorias privadas</FormLabel>
                  <div className="max-h-56 space-y-1 overflow-y-auto rounded-md border-2 border-ink/15 bg-card p-3">
                    {tags === undefined ? (
                      <p className="text-sm text-muted-foreground">
                        A carregar categorias…
                      </p>
                    ) : privateTags.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        Ainda não existem categorias privadas.
                      </p>
                    ) : (
                      privateTags.map((tag) => {
                        const checked = field.value.includes(tag._id);
                        return (
                          <label
                            key={tag._id}
                            className="flex cursor-pointer items-center gap-2 rounded p-1 hover:bg-muted"
                          >
                            <Checkbox
                              checked={checked}
                              onCheckedChange={(state) => {
                                if (state) {
                                  field.onChange([...field.value, tag._id]);
                                } else {
                                  field.onChange(
                                    field.value.filter((id) => id !== tag._id),
                                  );
                                }
                              }}
                            />
                            <span className="flex min-w-0 items-center gap-2 text-sm">
                              <Lock className="size-3.5 shrink-0 text-muted-foreground" />
                              <span className="truncate font-medium">
                                {tag.name}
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

        {lastInviteUrl && (
          <div className="mt-4 rounded-md border-2 border-dashed border-ink/20 bg-muted/30 p-3 text-xs">
            <p className="font-medium mb-1">Link directo (caso o email falhe)</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 truncate rounded bg-card px-2 py-1 text-[11px]">
                {lastInviteUrl}
              </code>
              <Button
                size="sm"
                variant="outline"
                aria-label="Copiar link"
                onClick={() => {
                  navigator.clipboard.writeText(lastInviteUrl);
                  toast.success("Link copiado");
                }}
              >
                <Copy className="size-3.5" />
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function PendingInvitations() {
  // Convites vivem só no Clerk — não há reactividade automática.
  // Carregamos sob demanda quando o admin clica.
  const list = useAction(api.usersAdmin.listPendingInvitations);
  const revoke = useAction(api.usersAdmin.revokeInvitation);
  const [items, setItems] = useState<
    | {
        id: string;
        emailAddress: string;
        status: string;
        createdAt: number;
        role?: string;
        name?: string;
        brandName?: string;
        privateTagIds?: string[];
      }[]
    | null
  >(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await list();
      setItems(res);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro a carregar convites");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-display text-xl uppercase tracking-tight">
          Convites pendentes
        </h2>
        <Button
          variant="outline"
          size="sm"
          onClick={load}
          disabled={loading}
        >
          {loading ? "A carregar…" : items === null ? "Carregar" : "Recarregar"}
        </Button>
      </div>

      {items === null ? (
        <p className="text-sm text-muted-foreground">
          Carrega para ver os convites pendentes (consulta o Clerk).
        </p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Sem convites pendentes.
        </p>
      ) : (
        <ul className="divide-y-2 divide-ink/10 rounded-md border-2 border-ink/15 bg-card">
          {items.map((inv) => (
            <li
              key={inv.id}
              className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {inv.brandName ?? inv.emailAddress}
                </p>
                <p className="text-xs text-muted-foreground">
                  {inv.name ? `${inv.name} · ` : ""}
                  Enviado{" "}
                  {new Date(inv.createdAt).toLocaleString("pt-PT", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                  {inv.role ? ` · role: ${inv.role}` : ""}
                  {inv.privateTagIds?.length
                    ? ` · ${inv.privateTagIds.length} categorias privadas`
                    : ""}
                </p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive"
                onClick={async () => {
                  try {
                    await revoke({ invitationId: inv.id });
                    setItems((prev) =>
                      prev ? prev.filter((i) => i.id !== inv.id) : prev,
                    );
                    toast.success("Convite revogado");
                  } catch (e) {
                    toast.error(e instanceof Error ? e.message : "Erro");
                  }
                }}
              >
                <Trash2 className="size-3.5 mr-1" />
                Revogar
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function formatRelative(ts: number) {
  const now = Date.now();
  const diff = now - ts;
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const week = 7 * day;
  if (diff < minute) return "agora";
  if (diff < hour) return `há ${Math.floor(diff / minute)} min`;
  if (diff < day) return `há ${Math.floor(diff / hour)} h`;
  if (diff < week) return `há ${Math.floor(diff / day)} d`;
  return new Date(ts).toLocaleDateString("pt-PT", {
    day: "2-digit",
    month: "short",
  });
}
