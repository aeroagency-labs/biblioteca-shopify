// TODO(fase 3): Bunny.net iframe embed + Tiptap dúvidas tab + related videos query

export default async function VideoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <div className="aspect-video w-full rounded-md border-2 border-ink bg-ink shadow-brutal" />
      <h1 className="mt-6 font-display text-3xl uppercase tracking-tight">
        Vídeo #{id}
      </h1>
      <p className="mt-2 text-foreground/70">
        Player Bunny.net + tabs (descrição / dúvidas) + vídeos relacionados.
      </p>
    </div>
  );
}
