"use client";

import { useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { Check, MessageCircle, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  TiptapEditor,
  TiptapReadOnly,
  type TiptapEditableHandle,
} from "@/components/tiptap-editor";

/**
 * Componente cliente — render da thread de dúvidas.
 * `videoId` opcional: sem ele, mostra dúvidas gerais (não ligadas a vídeo).
 * Cliente vê só as suas; staff vê todas.
 */
export function QuestionThread({
  videoId,
  canAsk,
  emptyHint,
}: {
  videoId?: Id<"videos">;
  canAsk: boolean;
  emptyHint?: string;
}) {
  const byVideo = useQuery(
    api.questions.listByVideo,
    videoId ? { videoId } : "skip",
  );
  const general = useQuery(
    api.questions.listGeneral,
    videoId ? "skip" : {},
  );
  const questions = videoId ? byVideo : general;
  const [showForm, setShowForm] = useState(false);

  if (questions === undefined) {
    return <Skeleton className="h-32 w-full rounded-md" />;
  }

  return (
    <div className="space-y-6">
      {canAsk && !showForm && (
        <Button
          onClick={() => setShowForm(true)}
          className="shadow-brutal-sm"
        >
          <Sparkles className="size-4 mr-2" />
          Abrir nova dúvida
        </Button>
      )}

      {canAsk && showForm && (
        <NewQuestionForm
          videoId={videoId}
          onDone={() => setShowForm(false)}
        />
      )}

      {questions.length === 0 ? (
        <EmptyState hint={emptyHint} />
      ) : (
        <div className="space-y-4">
          {questions.map((q) => (
            <QuestionCard key={q._id} question={q} />
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyState({ hint }: { hint?: string }) {
  return (
    <div className="rounded-md border-2 border-dashed border-ink/20 bg-muted/30 p-8 text-center text-muted-foreground">
      <MessageCircle className="mx-auto size-8 mb-3 text-muted-foreground/60" />
      <p className="font-medium">Sem dúvidas ainda</p>
      <p className="mt-1 text-sm">
        {hint ??
          "Se algo neste vídeo te baralhou, abre uma dúvida — a Inês ou a equipa respondem assim que possível."}
      </p>
    </div>
  );
}

function NewQuestionForm({
  videoId,
  onDone,
}: {
  videoId?: Id<"videos">;
  onDone: () => void;
}) {
  const editorRef = useRef<TiptapEditableHandle | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const create = useMutation(api.questions.create);

  async function submit() {
    const flushed = editorRef.current?.flush();
    if (!flushed) return;
    if (flushed.content.length < 12) {
      toast.error("Escreve uma dúvida um pouco mais detalhada");
      return;
    }
    setSubmitting(true);
    try {
      await create({
        videoId,
        questionContent: flushed.content,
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
      toast.success("Dúvida enviada");
      editorRef.current?.reset();
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao enviar");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-3">
      <TiptapEditor
        placeholder="Descreve a dúvida — pode incluir screenshots."
        handleRef={editorRef}
        minHeight={160}
      />
      <div className="flex gap-2">
        <Button onClick={submit} disabled={submitting} className="shadow-brutal-sm">
          <Send className="size-4 mr-2" />
          {submitting ? "A enviar…" : "Enviar dúvida"}
        </Button>
        <Button
          variant="outline"
          onClick={onDone}
          disabled={submitting}
        >
          Cancelar
        </Button>
      </div>
    </div>
  );
}

type Question = NonNullable<
  ReturnType<typeof useQuery<typeof api.questions.listByVideo>>
>[number];

function statusLabel(status: Question["status"]) {
  switch (status) {
    case "open":
      return { label: "À espera", tone: "bg-muted text-foreground/70" };
    case "answered":
      return { label: "Respondida", tone: "bg-foreground text-background" };
    case "resolved":
      return { label: "Fechada", tone: "bg-neon text-neon-foreground" };
  }
}

function QuestionCard({ question }: { question: Question }) {
  const resolve = useMutation(api.questions.resolve);
  const status = statusLabel(question.status);
  const askedAt = new Date(question._creationTime).toLocaleString("pt-PT", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  const askerAttachments = question.attachments.filter((a) => !a.isAnswer);
  const answerAttachments = question.attachments.filter((a) => a.isAnswer);

  return (
    <div className="rounded-md border-2 border-ink/15 bg-card p-5 shadow-brutal-sm">
      <div className="flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-display uppercase tracking-wider text-foreground">
            {question.asker.name ?? question.asker.email}
          </span>
          <span className="text-muted-foreground">·</span>
          <span className="text-muted-foreground">{askedAt}</span>
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider ${status.tone}`}
        >
          {status.label}
        </span>
      </div>

      <div className="mt-3">
        <TiptapReadOnly content={question.questionContent} />
      </div>

      {askerAttachments.length > 0 && (
        <AttachmentList items={askerAttachments} label="Anexos" />
      )}

      {question.answerContent ? (
        <div className="mt-5 rounded-md border-l-4 border-neon bg-muted/40 p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Check className="size-3" />
            <span className="font-display uppercase tracking-wider text-foreground">
              {question.answerer?.name ?? "Equipa"}
            </span>
            {question.answeredAt && (
              <>
                <span>·</span>
                <span>
                  {new Date(question.answeredAt).toLocaleString("pt-PT", {
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </>
            )}
          </div>
          <div className="mt-2">
            <TiptapReadOnly content={question.answerContent} />
          </div>
          {answerAttachments.length > 0 && (
            <AttachmentList items={answerAttachments} label="Anexos da resposta" />
          )}

          {question.status === "answered" && (
            <Button
              size="sm"
              variant="outline"
              className="mt-3"
              onClick={async () => {
                try {
                  await resolve({ questionId: question._id });
                  toast.success("Dúvida fechada");
                } catch {
                  toast.error("Não foi possível fechar");
                }
              }}
            >
              <Check className="size-3.5 mr-1" />
              Marcar resolvida
            </Button>
          )}
        </div>
      ) : (
        <p className="mt-4 text-xs text-muted-foreground italic">
          Ainda sem resposta. A Inês recebe um sinal automático no painel.
        </p>
      )}
    </div>
  );
}

function AttachmentList({
  items,
  label,
}: {
  items: Question["attachments"];
  label: string;
}) {
  return (
    <div className="mt-3">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.map((a) =>
          a.url && a.contentType.startsWith("image/") ? (
            <a
              key={a._id}
              href={a.url}
              target="_blank"
              rel="noreferrer"
              className="block"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={a.url}
                alt={a.filename}
                className="h-24 w-24 rounded-md border-2 border-ink/15 object-cover hover:opacity-90"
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
    </div>
  );
}
