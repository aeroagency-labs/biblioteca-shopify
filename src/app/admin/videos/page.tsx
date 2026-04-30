import { requireAdmin } from "@/lib/auth";
import { VideosManager } from "./_components/videos-manager";

export default async function AdminVideosPage() {
  await requireAdmin();
  return (
    <div>
      <div>
        <h1 className="font-display text-4xl uppercase tracking-tight">
          Vídeos
        </h1>
        <p className="mt-2 text-foreground/70">
          Cola Bunny Video ID, escreve título e descrição, atribui tags.
        </p>
      </div>
      <VideosManager />
    </div>
  );
}
