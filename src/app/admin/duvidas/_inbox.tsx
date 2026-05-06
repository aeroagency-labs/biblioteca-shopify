"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const FILTERS = [
  { key: "open", label: "Em aberto" },
  { key: "answered", label: "Respondidas" },
  { key: "resolved", label: "Fechadas" },
  { key: "all", label: "Tudo" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

export function AdminQuestionsInbox() {
  const [filter, setFilter] = useState<FilterKey>("open");
  const items = useQuery(api.questions.listOpenForStaff, { status: filter });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Button
            key={f.key}
            variant={filter === f.key ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(f.key)}
            className={cn(filter === f.key && "shadow-brutal-sm")}
          >
            {f.label}
          </Button>
        ))}
      </div>

      {items === undefined ? (
        <Skeleton className="h-40 w-full rounded-md" />
      ) : items.length === 0 ? (
        <EmptyState filter={filter} />
      ) : (
        <ul className="divide-y-2 divide-ink/10 rounded-md border-2 border-ink/15 bg-card">
          {items.map((q) => {
            const snippet = extractTextSnippet(q.questionContent);
            const time = new Date(q._creationTime).toLocaleString("pt-PT", {
              day: "2-digit",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            });
            return (
              <li key={q._id}>
                <Link
                  href={`/admin/duvidas/${q._id}`}
                  className="block px-5 py-4 transition hover:bg-muted/40"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-display uppercase tracking-wider text-foreground">
                          {q.asker.name ?? q.asker.email}
                        </span>
                        <span>·</span>
                        <span className="truncate">
                          {q.video?.title ?? (
                            <span className="italic">Dúvida geral</span>
                          )}
                        </span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-sm text-foreground/80">
                        {snippet}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <StatusPill status={q.status} />
                      <span className="text-[10px] text-muted-foreground">
                        {time}
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function EmptyState({ filter }: { filter: FilterKey }) {
  const messages: Record<FilterKey, string> = {
    open: "Nada em aberto. Bom trabalho.",
    answered: "Sem respostas a aguardar fecho.",
    resolved: "Ainda sem dúvidas fechadas.",
    all: "Não há dúvidas no histórico.",
  };
  return (
    <div className="rounded-md border-2 border-dashed border-ink/20 bg-muted/30 p-10 text-center">
      <Inbox className="mx-auto size-8 mb-2 text-muted-foreground/60" />
      <p className="text-sm text-muted-foreground">{messages[filter]}</p>
    </div>
  );
}

function StatusPill({ status }: { status: "open" | "answered" | "resolved" }) {
  const map = {
    open: { label: "À espera", tone: "bg-muted text-foreground/70" },
    answered: { label: "Respondida", tone: "bg-foreground text-background" },
    resolved: { label: "Fechada", tone: "bg-neon text-neon-foreground" },
  } as const;
  const { label, tone } = map[status];
  return (
    <span className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider ${tone}`}>
      {label}
    </span>
  );
}

/**
 * Extrai texto plano de Tiptap JSON serializado para mostrar como snippet.
 * Fallback para o input cru se não fizer parse.
 */
function extractTextSnippet(json: string): string {
  try {
    const doc = JSON.parse(json) as {
      content?: Array<{
        content?: Array<{ text?: string; type?: string }>;
      }>;
    };
    const parts: string[] = [];
    for (const block of doc.content ?? []) {
      for (const node of block.content ?? []) {
        if (node.text) parts.push(node.text);
      }
    }
    return parts.join(" ").slice(0, 220);
  } catch {
    return json.slice(0, 220);
  }
}
