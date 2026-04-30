type Props = {
  libraryId: string;
  videoId: string;
  autoplay?: boolean;
};

export function BunnyPlayer({ libraryId, videoId, autoplay = false }: Props) {
  if (!libraryId || !videoId) {
    return (
      <div className="aspect-video w-full rounded-md border-2 border-dashed border-ink/30 bg-muted flex items-center justify-center text-muted-foreground text-sm">
        Vídeo sem Bunny ID configurado
      </div>
    );
  }

  const src = `https://iframe.mediadelivery.net/embed/${libraryId}/${videoId}?autoplay=${
    autoplay ? "true" : "false"
  }&loop=false&muted=false&preload=true&responsive=true`;

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-md border-2 border-ink shadow-brutal">
      <iframe
        src={src}
        loading="lazy"
        allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
        allowFullScreen
        className="absolute inset-0 size-full border-0"
      />
    </div>
  );
}
