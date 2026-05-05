"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { cn } from "@/lib/utils";

/**
 * Badge reactivo para o sidebar admin junto a "Dúvidas".
 * Mostra dúvidas em aberto. Esconde-se a zero.
 */
export function UnreadBadge({ className }: { className?: string }) {
  const count = useQuery(api.questions.unreadCount);
  if (!count || count === 0) return null;
  return (
    <span
      className={cn(
        "ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-foreground px-1.5 text-[10px] leading-none text-background",
        "h-5",
        className,
      )}
      aria-label={`${count} por responder`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
