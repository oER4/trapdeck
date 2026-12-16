import { useState } from "react";
import { ActionIcon, Group, Textarea, Title } from "@mantine/core";
import SendIcon from "~icons/bi/send-fill";
import { useComments, useCreateComment } from "./queries.ts";
import { CommentItem } from "./CommentItem.tsx";

type Props = {
  slideId: string;
  slideOwner: string;
  me: string | undefined;
};

export function CommentSection({ slideId, slideOwner, me }: Props) {
  const { data } = useComments(slideId);
  const create = useCreateComment(slideId);
  const [body, setBody] = useState("");

  const submit = () => {
    const text = body.trim();
    if (!text) return;
    create.mutate(text, { onSuccess: () => setBody("") });
  };

  return (
    <section className="mt-12">
      <Title order={2}>コメント{data && `（${data.total}）`}</Title>

      <Group gap="xs" wrap="nowrap" align="flex-start" mt="md">
        <Textarea
          value={body}
          onChange={(e) => setBody(e.currentTarget.value)}
          autosize
          minRows={1}
          maxLength={2000}
          placeholder="コメントを書く"
          error={create.error?.message}
          className="flex-1"
        />
        <ActionIcon
          variant="subtle"
          size="lg"
          className="text-fg-secondary"
          onClick={submit}
          loading={create.isPending}
          aria-label="コメントを送信"
        >
          <SendIcon />
        </ActionIcon>
      </Group>

      <div className="mt-8 flex flex-col gap-6">
        {data?.items.map((c) => (
          <CommentItem key={c.id} comment={c} me={me} slideOwner={slideOwner} />
        ))}
      </div>
    </section>
  );
}
