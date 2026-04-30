import { requireAdmin } from "@/lib/auth";
import { TagsManager } from "./_components/tags-manager";

export default async function AdminTagsPage() {
  await requireAdmin();
  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-4xl uppercase tracking-tight">
            Categorias
          </h1>
          <p className="mt-2 text-foreground/70">
            Tags atribuídas aos vídeos. Múltiplas por vídeo (decisão 10A).
          </p>
        </div>
      </div>
      <TagsManager />
    </div>
  );
}
