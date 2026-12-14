import { useSlideList } from "../features/slides/queries.ts";
import { SlideGrid } from "../features/slides/SlideGrid.tsx";
import { usePopularTags } from "../features/tags/queries.ts";
import { Badge, TextInput, Group } from "@mantine/core";
import { Link } from "react-router";
import { useDebouncedValue } from "@mantine/hooks";
import { useState } from "react";
import { SlideGridSkeleton } from "../features/slides/SlideGridSkeleton.tsx";
import { ErrorView } from "../components/ErrorView.tsx";

export function Dashboard() {
  const [search, setSearch] = useState("");
  const [q] = useDebouncedValue(search, 300);

  const tags = usePopularTags();
  const { data, isPending, isError, hasNextPage, isFetchingNextPage, fetchNextPage, refetch } =
    useSlideList({
      q: q === "" ? undefined : q,
    });

  const slides = data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <div className="mx-auto max-w-[1136px] px-6 py-8">
      <Group justify="space-between" mb="lg">
        <h1 className="text-3xl font-bold">スライド一覧</h1>
        <TextInput
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
          placeholder="タイトル・説明・タグで検索"
          className="w-[400px]"
        />
      </Group>
      {isPending ? (
        <SlideGridSkeleton />
      ) : isError ? (
        <ErrorView onRetry={() => refetch()} />
      ) : slides.length === 0 ? (
        <p className="py-12 text-center text-fg-muted">見つかりませんでした</p>
      ) : (
        <SlideGrid
          slides={slides}
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
          fetchNextPage={fetchNextPage}
          autoLoad={data.pages.length < 3}
        />
      )}
      <h2 className="mt-12 mb-4 text-2xl font-bold">人気のタグ</h2>
      <div className="flex flex-wrap gap-3">
        {tags.data?.items.map((tag) => (
          <Badge
            key={tag.name}
            component={Link}
            to={`/tags/${encodeURIComponent(tag.name)}`}
            size="lg"
            variant="light"
            tt="none"
          >
            # {tag.name}
          </Badge>
        ))}
      </div>
    </div>
  );
}
