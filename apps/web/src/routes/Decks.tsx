import { useSlideList } from "../features/slides/queries.ts";
import { TextInput, Group } from "@mantine/core";
import { useParams } from "react-router";
import { useDebouncedValue } from "@mantine/hooks";
import { useState } from "react";
import { SlideListBody } from "../features/slides/SlideListBody.tsx";
export function Deck() {
  const [search, setSearch] = useState("");
  const [q] = useDebouncedValue(search, 300);

  const { user = "" } = useParams();
  const list = useSlideList({
    uploadedBy: user,
    q: q === "" ? undefined : q,
  });

  return (
    <div className="mx-auto max-w-[1136px] px-6 py-8">
      <Group justify="space-between" mb="lg">
        <h1 className="text-3xl font-bold"> {user}のスライド一覧</h1>
        <TextInput
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
          placeholder="タイトル・説明・タグで検索"
          className="w-[400px]"
        />
      </Group>
      <SlideListBody query={list} />
    </div>
  );
}
