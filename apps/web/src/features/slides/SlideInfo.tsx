import type { components } from "api";
import {
  Title,
  Group,
  Text,
  Avatar,
  ActionIcon,
  Button,
  Modal,
  TextInput,
  Textarea,
} from "@mantine/core";
import { Link, useNavigate } from "react-router";
import { useDisclosure } from "@mantine/hooks";
import { BookmarkButton } from "../bookmarks/BookmarkButton";
import { LikeButton } from "../likes/LikeButton";
import { useMe } from "../auth/queries.ts";
import { useDeleteSlide, useUpdateSlide } from "./queries.ts";
import { TagList } from "../tags/TagList.tsx";
import TrashIcon from "~icons/bi/trash";
import { useState } from "react";
import EditIcon from "~icons/bi/pencil";
import CheckIcon from "~icons/bi/check-lg";
import XIcon from "~icons/bi/x-lg";
type SlideDetail = components["schemas"]["SlideDetail"];
type Props = { slide: SlideDetail };
export function SlideInfo({ slide }: Props) {
  const { data: me } = useMe();
  const isOwner = me?.user.username === slide.uploadedBy;
  const [opened, { open, close }] = useDisclosure(false);
  const deleteSlide = useDeleteSlide(slide.id);
  const navigate = useNavigate();
  const update = useUpdateSlide(slide.id);
  const [editing, setEditing] = useState<"title" | "description" | null>(null);
  const [draft, setDraft] = useState("");

  const startEdit = (field: "title" | "description") => {
    setDraft(slide[field]);
    setEditing(field);
  };
  const save = () => {
    if (!editing) return;
    update.mutate({ [editing]: draft }, { onSuccess: () => setEditing(null) });
  };
  return (
    <div>
      <Group gap="xs" wrap="nowrap">
        {editing === "title" ? (
          <>
            <TextInput
              value={draft}
              onChange={(e) => setDraft(e.currentTarget.value)}
              maxLength={25}
              error={update.error?.message}
              size="lg"
              className="flex-1"
            />
            <ActionIcon
              variant="subtle"
              className="text-fg-secondary"
              onClick={save}
              loading={update.isPending}
              aria-label="保存"
            >
              <CheckIcon />
            </ActionIcon>
            <ActionIcon
              variant="subtle"
              className="text-fg-secondary"
              onClick={() => setEditing(null)}
              aria-label="キャンセル"
            >
              <XIcon />
            </ActionIcon>
          </>
        ) : (
          <>
            <Title order={2}>{slide.title}</Title>
            {isOwner && (
              <>
                <ActionIcon
                  variant="subtle"
                  className="text-fg-secondary"
                  onClick={() => startEdit("title")}
                  aria-label="タイトルを編集"
                >
                  <EditIcon />
                </ActionIcon>
                <ActionIcon variant="subtle" color="red" onClick={open} aria-label="スライドを削除">
                  <TrashIcon />
                </ActionIcon>
              </>
            )}
          </>
        )}
      </Group>
      <TagList tags={slide.tags} className="mt-3" />
      <Group gap="xs" wrap="nowrap" align="flex-start" mt="md">
        {editing === "description" ? (
          <>
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.currentTarget.value)}
              maxLength={4000}
              autosize
              minRows={3}
              error={update.error?.message}
              className="flex-1"
            />
            <ActionIcon
              variant="subtle"
              className="text-fg-secondary"
              onClick={save}
              loading={update.isPending}
              aria-label="保存"
            >
              <CheckIcon />
            </ActionIcon>
            <ActionIcon
              variant="subtle"
              className="text-fg-secondary"
              onClick={() => setEditing(null)}
              aria-label="キャンセル"
            >
              <XIcon />
            </ActionIcon>
          </>
        ) : (
          <>
            <Text className="whitespace-pre-wrap">{slide.description}</Text>
            {isOwner && (
              <ActionIcon
                variant="subtle"
                className="text-fg-secondary"
                onClick={() => startEdit("description")}
                aria-label="説明文を編集"
              >
                <EditIcon />
              </ActionIcon>
            )}
          </>
        )}
      </Group>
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
