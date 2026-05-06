"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { ArrowLeft, Check, Send, Trash2, Video } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
  TiptapEditor,
  TiptapReadOnly,
  type TiptapEditableHandle,
} from "@/components/tiptap-editor";

export function AdminQuestionDetail({
  questionId,
}: {
  questionId: Id<"questions">;
}) {
  const data = useQuery(api.questions.getById, { questionId });

  if (data === undefined) {
    return <Skeleton className="h-64 w-full rounded-md" />;
  }

  if (data === null) {
    return (
      <div className="rounded-md border-2 border-dashed border-ink/20 bg-muted/30 p-10 text-center">
        <p className="font-medium">Dúvida não encontrada</p>
        <Link
          href="/admin/duvidas"
          className="mt-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> Voltar à inbox
        </Link>
      </div>
    );
  }

  const question = data;
  const askerAttachments = question.attachments.filter((a) => !a.isAnswer);
  const answerAttachments = question.attachments.filter((a) => a.isAnswer);
  const askedAt = new Date(question._creationTime).toLocaleString("pt-PT", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // @ts-expect-error — extra field added by getById
  const video: { _id: Id<"videos">; title: string } | null = question.video;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/admin/duvidas"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Inbox
        </Link>
        <DangerActions questionId={questionId} status={question.status} />
      </div>

      <header className="space-y-2">
        <h1 className="font-display text-3xl uppercase tracking-tight">
          Dúvida de {question.asker.name ?? question.asker.email}
        </h1>
        <p className="text-xs text-muted-foreground">
          {askedAt}
          {video ? (
            <>
              {" · "}
              <Link
                href={`/app/video/${video._id}`}
                target="_blank"
                className="inline-flex items-center gap-1 underline"
              >
                <Video className="size-3" /> {video.title}
              </Link>
            </>
          ) : (
            <span className="italic"> · Dúvida geral</span>
          )}
        </p>
      </header>

      <section className="rounded-md border-2 border-ink/15 bg-card p-5 shadow-brutal-sm">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
          Pergunta
        </p>
        <div className="mt-2">
          <TiptapReadOnly content={question.questionContent} />
        </div>
        {askerAttachments.length > 0 && (
          <AttachmentList items={askerAttachments} />
        )}
      </section>

      {question.answerContent ? (
        <section className="rounded-md border-l-4 border-neon bg-card p-5">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Resposta de {question.answerer?.name ?? "Equipa"}
          </p>
          <div className="mt-2">
            <TiptapReadOnly content={question.answerContent} />
          </div>
          {answerAttachments.length > 0 && (
            <AttachmentList items={answerAttachments} />
          )}
        </section>
      ) : (
        <AnswerForm questionId={questionId} />
      )}
    </div>
  );
}

function AnswerForm({ questionId }: { questionId: Id<"questions"> }) {
  const editorRef = useRef<TiptapEditableHandle | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const answer = useMutation(api.questions.answer);

  async function submit() {
    const flushed = editorRef.current?.flush();
    if (!flushed) return;
    if (flushed.content.length < 8) {
      toast.error("Escreve uma resposta");
      return;
    }
    setSubmitting(true);
    try {
      await answer({
        questionId,
        answerContent: flushed.content,
        attachmentMeta:
          flushed.attachments.length > 0
            ? flushed.attachments.map((a) => ({
                storageId: a.storageId as Id<"_storage">,
                filename: a.filename,
                contentType: a.contentType,
                size: a.size,
              }))
            : undefined,
      });
      toast.success("Resposta enviada");
      editorRef.current?.reset();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao responder");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">
        Responder
      </p>
      <TiptapEditor
        placeholder="Escreve a resposta. Anexa screenshots se ajudar."
        handleRef={editorRef}
        minHeight={180}
      />
      <Button
        onClick={submit}
        disabled={submitting}
        className="mt-3 shadow-brutal-sm"
      >
        <Send className="size-4 mr-2" />
        {submitting ? "A enviar…" : "Enviar resposta"}
      </Button>
    </section>
  );
}

function DangerActions({
  questionId,
  status,
}: {
  questionId: Id<"questions">;
  status: "open" | "answered" | "resolved";
}) {
  const resolve = useMutation(api.questions.resolve);
  const remove = useMutation(api.questions.remove);

  return (
    <div className="flex items-center gap-2">
      {status !== "resolved" && (
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            try {
              await resolve({ questionId });
              toast.success("Marcada como resolvida");
            } catch {
              toast.error("Não foi possível fechar");
            }
          }}
        >
          <Check className="size-3.5 mr-1" /> Fechar
        </Button>
      )}
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button size="sm" variant="ghost" className="text-destructive">
            <Trash2 className="size-3.5 mr-1" /> Apagar
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar dúvida?</AlertDialogTitle>
            <AlertDialogDescription>
              Apaga a dúvida e todos os anexos. Não pode ser revertido.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                try {
                  await remove({ questionId });
                  toast.success("Dúvida apagada");
                  // Volta para inbox
                  window.location.href = "/admin/duvidas";
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Erro");
                }
              }}
            >
              Apagar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

type AttachmentItem = {
  _id: Id<"questionAttachments">;
  url: string | null;
  filename: string;
  contentType: string;
};

function AttachmentList({ items }: { items: AttachmentItem[] }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {items.map((a) =>
        a.url && a.contentType.startsWith("image/") ? (
          <a
            key={a._id}
            href={a.url}
            target="_blank"
            rel="noreferrer"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={a.url}
              alt={a.filename}
              className="h-28 w-28 rounded-md border-2 border-ink/15 object-cover hover:opacity-90"
            />
          </a>
        ) : (
          <a
            key={a._id}
            href={a.url ?? "#"}
            target="_blank"
            rel="noreferrer"
            className="text-xs underline"
          >
            {a.filename}
          </a>
        ),
      )}
    </div>
  );
}
