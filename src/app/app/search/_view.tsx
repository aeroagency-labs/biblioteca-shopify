"use client";

import { useState, useEffect } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { VideoCard } from "@/components/video-card";
import { Skeleton } from "@/components/ui/skeleton";

export function SearchView() {
  const [input, setInput] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebounced(input), 250);
    return () => clearTimeout(t);
  }, [input]);

  const results = useQuery(
    api.videos.search,
    debounced.trim() ? { query: debounced } : "skip",
  );

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="font-display text-4xl uppercase tracking-tight">
        Pesquisa
      </h1>
      <div className="relative mt-6">
        <Search className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          autoFocus
          placeholder="Procura por título…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="pl-12 h-14 text-lg border-2 border-ink/15 shadow-brutal-sm"
        />
      </div>

      <div className="mt-8">
        {!debounced.trim() ? (
          <p className="text-muted-foreground">
            Escreve para procurar vídeos por título.
          </p>
        ) : results === undefined ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[4/3] rounded-md" />
            ))}
          </div>
        ) : results.length === 0 ? (
          <p className="text-muted-foreground">
            Sem resultados para “{debounced}”.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {results.map((video) => (
              <VideoCard key={video._id} video={video} showTags={false} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
