export default function AdminVideosPage() {
  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-4xl uppercase tracking-tight">
          Vídeos
        </h1>
        <button className="rounded-md bg-foreground px-4 py-2 text-sm text-background shadow-brutal-sm transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none">
          + Novo vídeo
        </button>
      </div>
      <p className="mt-2 text-foreground/70">
        CRUD de vídeos. Cola Bunny Video ID, escreve título/descrição, atribui
        tags, marca welcome.
      </p>
    </div>
  );
}
