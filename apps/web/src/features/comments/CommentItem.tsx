import { useState } from "react";
import { ActionIcon, Avatar, Group, Text, Textarea } from "@mantine/core";
import { Link } from "react-router";
import type { components } from "api";
import EditIcon from "~icons/bi/pencil";
import TrashIcon from "~icons/bi/trash";
import CheckIcon from "~icons/bi/check-lg";
import XIcon from "~icons/bi/x-lg";
import { useDeleteComment, useUpdateComment } from "./queries.ts";

type Comment = components["schemas"]["Comment"];
type Props = { comment: Comment; me: string | undefined; slideOwner: string };

export function CommentItem({ comment, me, slideOwner }: Props) {
  const update = useUpdateComment(comment.slideId);
  const remove = useDeleteComment(comment.slideId);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  const isAuthor = me === comment.commentedBy;
  const canDelete = isAuthor || me === slideOwner;
  const edited = comment.updatedAt !== comment.createdAt;

  const save = () => {
    const text = draft.trim();
    if (!text) return;
    update.mutate({ commentId: comment.id, body: text }, { onSuccess: () => setEditing(false) });
  };

  return (
    <Group gap="md" wrap="nowrap" align="flex-start">
      <Link to={`/decks/${comment.commentedBy}`}>
        <Avatar src={`https://q.trap.jp/api/v3/public/icon/${comment.commentedBy}`} />
      </Link>
      <div className="min-w-0 flex-1">
        <Group gap="xs">
          <Text component={Link} to={`/decks/${comment.commentedBy}`} fw={700}>
            {comment.commentedBy}
          </Text>
          <Text size="sm" className="text-fg-muted">
            {new Date(comment.createdAt).toLocaleDateString("ja-JP")}
            {edited && "（編集済み）"}
          </Text>
          {!editing && isAuthor && (
            <ActionIcon
              size="sm"
              variant="subtle"
              className="text-fg-secondary"
              onClick={() => {
                setDraft(comment.body);
                setEditing(true);
              }}
              aria-label="コメントを編集"
            >
              <EditIcon />
            </ActionIcon>
          )}
          {!editing && canDelete && (
            <ActionIcon
              size="sm"
              variant="subtle"
              color="red"
              onClick={() => remove.mutate(comment.id)}
              loading={remove.isPending}
              aria-label="コメントを削除"
            >
              <TrashIcon />
            </ActionIcon>
          )}
        </Group>

        {editing ? (
          <Group gap="xs" wrap="nowrap" align="flex-start" mt={4}>
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.currentTarget.value)}
              autosize
              maxLength={2000}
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
              onClick={() => setEditing(false)}
              aria-label="キャンセル"
            >
              <XIcon />
            </ActionIcon>
          </Group>
        ) : (
          <Text className="whitespace-pre-wrap break-words">{comment.body}</Text>
        )}
      </div>
    </Group>
  );
}
