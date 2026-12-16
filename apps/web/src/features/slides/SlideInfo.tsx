import type { components } from "api";
import { Title, Badge, Group, Text, Avatar } from "@mantine/core";
import { Link } from "react-router";
import { BookmarkButton } from "../bookmarks/BookmarkButton";
import { LikeButton } from "../likes/LikeButton";
type SlideDetail = components["schemas"]["SlideDetail"];
type Props = { slide: SlideDetail };

export function SlideInfo({ slide }: Props) {
  return (
    <div>
      <Title order={2}>{slide.title}</Title>
      <Group gap={6} mt="sm">
        {slide.tags.map((name) => (
          <Badge
            key={name}
            component={Link}
            to={`/tags/${encodeURIComponent(name)}`}
            variant="light"
            tt="none"
          >
            {name}
          </Badge>
        ))}
      </Group>
      <Text mt="md" className="whitespace-pre-wrap">
        {slide.description}
      </Text>
      <Group justify="space-between" mt="lg">
        <Link to={`/decks/${slide.uploadedBy}`} className="flex items-center gap-3">
          <Avatar size="lg" src={`https://q.trap.jp/api/v3/public/icon/${slide.uploadedBy}`} />
          <div>
            <Text fw={700}>{slide.uploadedBy}</Text>
            <Text size="sm" c="dimmed">
              {new Date(slide.createdAt).toLocaleDateString("ja-JP")}
            </Text>
          </div>
        </Link>
        <Group gap={4}>
          <BookmarkButton slideId={slide.id} bookmarkedByMe={slide.bookmarkedByMe} />
          <LikeButton slideId={slide.id} likedByMe={slide.likedByMe} likeCount={slide.likeCount} />
        </Group>
      </Group>
    </div>
  );
}
