import { useSlideList } from "../features/slides/queries.ts";
import { SlideGrid } from "../features/slides/SlideGrid.tsx";
import { usePopularTags } from "../features/tags/queries.ts";
import { Badge } from "@mantine/core";
import { Link } from "react-router";
export function Dashboard() {
  const tags = usePopularTags();
  const { data, isPending, isError, hasNextPage, isFetchingNextPage, fetchNextPage } = useSlideList(
    {},
  );

  if (isPending) return <p>読み込み中…</p>;
  if (isError) return <p>読み込めませんでした</p>;

  const slides = data.pages.flatMap((page) => page.items);

  return (
    <div className="mx-auto max-w-[1136px] px-6 py-8">
      <h1 className="mb-6 text-3xl font-bold">スライド一覧</h1>

      <SlideGrid
        slides={slides}
        hasNextPage={hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
        fetchNextPage={fetchNextPage}
        autoLoad={data.pages.length < 3}
      />

      <h2 className="mt-12 mb-4 text-2xl font-bold">人気のタグ</h2>
      <div className="flex flex-wrap gap-3">
        {tags.data?.items.map((tag) => (
          <Badge
            key={tag.name}
            component={Link}
            to={`/tags/${encodeURIComponent(tag.name)}`}
            size="lg"
            variant="light"
          >
            # {tag.name}
          </Badge>
        ))}
      </div>
    </div>
  );
}
