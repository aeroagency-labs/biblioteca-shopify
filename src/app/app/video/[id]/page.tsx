import { VideoPlayerView } from "./_player-view";
import type { Id } from "../../../../../convex/_generated/dataModel";

export default async function VideoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <VideoPlayerView videoId={id as Id<"videos">} />;
}
