import { TagListing } from "./_listing";

export default async function TagPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <TagListing slug={slug} />;
}
