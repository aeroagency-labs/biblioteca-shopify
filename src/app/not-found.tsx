import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="max-w-md text-center">
        <div className="mx-auto inline-flex size-12 items-center justify-center rounded-md border-2 border-ink bg-card shadow-brutal-sm">
          <Compass className="size-5" />
        </div>
        <h1 className="mt-6 font-display text-5xl uppercase tracking-tight">
          404
        </h1>
        <p className="mt-3 text-sm text-foreground/70">
          Não encontrámos esta página. Pode ter sido removida ou o link estar
          gasto.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild className="shadow-brutal-sm">
            <Link href="/">Página inicial</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/sign-in">Entrar</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
