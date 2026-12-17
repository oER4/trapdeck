import { useSlideList } from "../features/slides/queries.ts";
import { usePopularTags } from "../features/tags/queries.ts";
import { Badge, TextInput, Group } from "@mantine/core";
import { Link } from "react-router";
import { useDebouncedValue } from "@mantine/hooks";
import { useState } from "react";
import { SlideListBody } from "../features/slides/SlideListBody.tsx";
export function Dashboard() {
  const [search, setSearch] = useState("");
  const [q] = useDebouncedValue(search, 300);

  const tags = usePopularTags();
  const list = useSlideList({
    q: q === "" ? undefined : q,
  });

  return (
    <div className="mx-auto max-w-[1136px] px-6 py-8">
      <Group justify="space-between" mb="lg">
        <h1 className="text-3xl font-bold">スライド一覧</h1>
        <TextInput
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
          placeholder="タイトル・説明・タグで検索"
          className="w-full md:w-[400px]"
        />
      </Group>
      <SlideListBody query={list} autoLoad={(list.data?.pages.length ?? 0) < 3} />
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
