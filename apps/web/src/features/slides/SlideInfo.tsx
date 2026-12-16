import type { components } from "api";
import { Title, Badge, Group, Text, Avatar, ActionIcon, Button, Modal } from "@mantine/core";
import { Link, useNavigate } from "react-router";
import { useDisclosure } from "@mantine/hooks";
import { BookmarkButton } from "../bookmarks/BookmarkButton";
import { LikeButton } from "../likes/LikeButton";
import { useMe } from "../auth/queries.ts";
import { useDeleteSlide } from "./queries.ts";
import TrashIcon from "~icons/bi/trash";
type SlideDetail = components["schemas"]["SlideDetail"];
type Props = { slide: SlideDetail };
export function SlideInfo({ slide }: Props) {
  const { data: me } = useMe();
  const isOwner = me?.user.username === slide.uploadedBy;
  const [opened, { open, close }] = useDisclosure(false); // 確認の Modal の開け閉め
  const deleteSlide = useDeleteSlide(slide.id);
  const navigate = useNavigate();
  return (
    <div>
      <Group gap="xs">
        <Title order={2}>{slide.title}</Title>
        {isOwner && (
          <ActionIcon variant="subtle" color="red" onClick={open} aria-label="スライドを削除">
            <TrashIcon />
          </ActionIcon>
        )}
      </Group>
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
      <Modal opened={opened} onClose={close} title="スライドを削除しますか？" centered>
        <Text>この操作は取り消せません</Text>
        <Group justify="flex-end" mt="md">
          <Button variant="default" onClick={close}>
            キャンセル
          </Button>
          <Button
            color="red"
            loading={deleteSlide.isPending}
            onClick={() => deleteSlide.mutate(undefined, { onSuccess: () => navigate("/") })}
          >
            削除する
          </Button>
        </Group>
      </Modal>
    </div>
  );
}
