"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Megaphone } from "lucide-react";

/**
 * Banner reactivo que aparece quando a Inês publica um aviso global em
 * `/admin/configuracoes`. Lê `app.notice` do `settings` table.
 */
export function NoticeBanner() {
  const notice = useQuery(api.settings.get, { key: "app.notice" });
  if (!notice || typeof notice !== "string" || !notice.trim()) return null;

  return (
    <div className="border-b-2 border-ink/10 bg-neon text-neon-foreground">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-6 py-2 text-sm">
        <Megaphone className="size-4 shrink-0" />
        <p className="font-medium">{notice}</p>
      </div>
    </div>
  );
}
