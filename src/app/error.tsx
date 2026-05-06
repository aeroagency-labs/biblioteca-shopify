"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertTriangle, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Root error boundary:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="max-w-md text-center">
        <div className="mx-auto inline-flex size-12 items-center justify-center rounded-md border-2 border-ink bg-foreground text-background shadow-brutal-sm">
          <AlertTriangle className="size-5" />
        </div>
        <h1 className="mt-6 font-display text-3xl uppercase tracking-tight">
          Algo correu mal
        </h1>
        <p className="mt-3 text-sm text-foreground/70">
          Houve um erro inesperado. Tenta de novo. Se persistir, fala com a
          Inês ({" "}
          <a
            href="mailto:ines@inesmorais.com"
            className="underline underline-offset-2"
          >
            ines@inesmorais.com
          </a>{" "}
          ).
        </p>
        {error.digest && (
          <p className="mt-2 text-[11px] text-muted-foreground">
            ref: {error.digest}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button onClick={reset} className="shadow-brutal-sm">
            <RefreshCcw className="size-4 mr-2" />
            Tentar de novo
          </Button>
          <Button variant="outline" asChild>
            <Link href="/">Voltar à página inicial</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
