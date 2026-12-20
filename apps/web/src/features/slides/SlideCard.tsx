import { Button, Card, Group, Image, Text } from "@mantine/core";
import { Link } from "react-router";
import type { components } from "api";
import { LikeButton } from "../likes/LikeButton.tsx";
import { BookmarkButton } from "../bookmarks/BookmarkButton.tsx";
import { TagList } from "../tags/TagList.tsx";
import LockIcon from "~icons/bi/lock";
type SlideSummary = components["schemas"]["SlideSummary"];
type Props = { slide: SlideSummary };

export function SlideCard({ slide }: Props) {
  return (
    <Card withBorder>
      {/* サムネイルも「スライドを見る」と同じ詳細ページへのリンクにする。
          同じリンクが2つ並ぶので、Tab での移動と読み上げはボタンの方だけにする */}
      <Card.Section component={Link} to={`/slide/${slide.id}`} tabIndex={-1} aria-hidden>
        <Image
          src={slide.thumbnailUrl}
          fallbackSrc="https://placehold.co/640x360?text=No+Image"
          className="aspect-video"
        />
      </Card.Section>

      <Group justify="space-between" wrap="nowrap" mt="sm">
        {/* min-w-0 がないとタイトルが縮まず、右のボタンがカードの外に押し出される */}
        <Group gap={6} wrap="nowrap" className="min-w-0">
          {/* only me のスライドは本人にしか届かないので、鍵マークで本人に知らせる */}
          {slide.visibility === "private" && (
            <LockIcon className="shrink-0 text-fg-muted" aria-label="自分だけに公開" />
          )}
          <Text fw={700} truncate className="min-w-0">
            {slide.title}
          </Text>
        </Group>
        <Group gap={4} wrap="nowrap" className="shrink-0">
          <LikeButton slideId={slide.id} likedByMe={slide.likedByMe} likeCount={slide.likeCount} />
          <BookmarkButton slideId={slide.id} bookmarkedByMe={slide.bookmarkedByMe} />
        </Group>
      </Group>

      {/* タグが無いカードでもボタンの位置がそろうよう、Badge 1つ分（20px）の高さを確保する */}
      <TagList tags={slide.tags} max={3} className="mt-3 min-h-5" />

      <Button component={Link} to={`/slide/${slide.id}`} mt="sm">
        スライドを見る
      </Button>
    </Card>
  );
}
