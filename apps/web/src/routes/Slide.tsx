import { useParams } from "react-router";
import { Skeleton, Title } from "@mantine/core";
import { useSlide } from "../features/slides/queries";
import { useMe } from "../features/auth/queries.ts";
import { ErrorView } from "../components/ErrorView";
import { SlideViewer } from "../features/slides/SlideViewer";
import { SlideInfo } from "../features/slides/SlideInfo";
import { CommentSection } from "../features/comments/CommentSection.tsx";
import { NotFound } from "../components/NotFound.tsx";
export function Slide() {
  const { id } = useParams();
  const { data, isPending, error, refetch } = useSlide(id!);
  const { data: me } = useMe();
  if (isPending) return <Skeleton height={600} />;
  if (error) {
    if ("code" in error && error.code === "SLIDE_NOT_FOUND") return <NotFound />;
    return <ErrorView onRetry={() => refetch()} />;
  }
  return (
    <>
      <div className="bg-surface-sunken py-8">
        <Title order={2} ta="center" mb="lg">
          {data.title}
        </Title>
        <SlideViewer fileUrl={data.fileUrl} />
      </div>
      <div className="mx-auto max-w-[1280px] px-6 py-8">
        <SlideInfo slide={data} />
        <CommentSection slideId={data.id} slideOwner={data.uploadedBy} me={me?.user.username} />
      </div>
    </>
  );
}
