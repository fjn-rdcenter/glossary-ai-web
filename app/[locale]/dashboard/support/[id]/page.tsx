import { SupportPostView } from "./support-post-view";

export default async function SupportPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <SupportPostView key={id} postId={id} />;
}
