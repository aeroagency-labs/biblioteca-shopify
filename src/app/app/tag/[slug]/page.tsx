export default async function TagPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <h1 className="font-display text-4xl uppercase tracking-tight">
        Categoria: {slug}
      </h1>
      <p className="mt-2 text-foreground/70">
        Lista de vídeos com a tag {slug}.
      </p>
    </div>
  );
}
