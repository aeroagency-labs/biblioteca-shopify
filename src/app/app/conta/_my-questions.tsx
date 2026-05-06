"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { ArrowRight, MessageCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function MyQuestionsView() {
  const items = useQuery(api.questions.listMine);

  if (items === undefined) {
    return <Skeleton className="h-40 w-full rounded-md" />;
  }

  if (items.length === 0) {
    return (
      <div className="rounded-md border-2 border-dashed border-ink/20 bg-muted/30 p-10 text-center">
        <MessageCircle className="mx-auto size-8 mb-3 text-muted-foreground/60" />
        <p className="font-medium">Sem dúvidas registadas</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Quando abrires uma dúvida num vídeo, vai aparecer aqui.
        </p>
      </div>
    );
  }

  // Respondidas mas ainda não fechadas → mostrar primeiro
  const sorted = [...items].sort((a, b) => {
    const order = (s: string) =>
      s === "answered" ? 0 : s === "open" ? 1 : 2;
    return order(a.status) - order(b.status);
  });

  return (
    <ul className="space-y-3">
      {sorted.map((q) => {
        const time = new Date(q._creationTime).toLocaleString("pt-PT", {
          day: "2-digit",
          month: "short",
        });
        const href = q.video ? `/app/video/${q.video._id}?tab=questions` : "/app";
        const subtitle = q.video?.title ?? "Dúvida geral";
        return (
          <li key={q._id}>
            <Link
              href={href}
              className="flex items-center justify-between gap-4 rounded-md border-2 border-ink/15 bg-card p-4 transition hover:shadow-brutal-sm"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="truncate">{subtitle}</span>
                  <span>·</span>
                  <span>{time}</span>
                </div>
                <p className="mt-1 text-sm font-medium">
                  {q.status === "answered" && (
                    <span className="text-foreground">Resposta nova</span>
                  )}
                  {q.status === "open" && (
                    <span className="text-muted-foreground">A aguardar resposta</span>
                  )}
                  {q.status === "resolved" && (
                    <span className="text-muted-foreground">Fechada</span>
                  )}
                </p>
              </div>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
