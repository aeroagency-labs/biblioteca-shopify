import Link from "next/link";
import Image from "next/image";
import { Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Doc } from "../../convex/_generated/dataModel";

type Props = {
  video: Doc<"videos"> & { tags?: Doc<"tags">[] };
  showTags?: boolean;
};

export function VideoCard({ video, showTags = true }: Props) {
  return (
    <Link
      href={`/app/video/${video._id}`}
      className="group flex flex-col overflow-hidden rounded-md border-2 border-ink/15 bg-card shadow-brutal-sm transition hover:-translate-y-0.5 hover:shadow-brutal"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-muted">
        {video.thumbnailUrl ? (
          <Image
            src={video.thumbnailUrl}
            alt={video.title}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition group-hover:scale-[1.02]"
            unoptimized
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <Play className="size-8" />
          </div>
        )}
        <div className="absolute right-3 top-3 rounded-full bg-foreground/85 p-2 opacity-0 transition group-hover:opacity-100">
          <Play className="size-4 fill-background text-background" />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="font-display text-lg uppercase leading-tight tracking-tight">
          {video.title}
        </h3>
        {showTags && video.tags && video.tags.length > 0 && (
          <div className="mt-auto flex flex-wrap gap-1">
            {video.tags.slice(0, 3).map((tag) => (
              <Badge key={tag._id} variant="outline" className="text-xs">
                {tag.name}
              </Badge>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
