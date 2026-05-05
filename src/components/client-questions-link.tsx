"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { MessageCircle } from "lucide-react";

/**
 * Link discreto no header do cliente para a vista pessoal de dúvidas.
 * Badge mostra quantas dúvidas têm respostas novas (status "answered").
 */
export function ClientQuestionsLink() {
  const count = useQuery(api.questions.unreadCount);

  return (
    <Link
      href="/app/conta"
      className="relative inline-flex size-9 items-center justify-center rounded-md border-2 border-ink/15 bg-card text-foreground transition hover:border-ink/30"
      title="As minhas dúvidas"
    >
      <MessageCircle className="size-4" />
      {count && count > 0 ? (
        <span className="absolute -right-1.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-neon px-1 text-[9px] font-bold leading-none text-neon-foreground border-2 border-background">
          {count > 9 ? "9+" : count}
        </span>
      ) : null}
    </Link>
  );
}
