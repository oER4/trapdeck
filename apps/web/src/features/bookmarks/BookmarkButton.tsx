import { ActionIcon } from "@mantine/core";
import { useMutationState } from "@tanstack/react-query";
import BookmarkIcon from "~icons/bi/bookmark";
import BookmarkFillIcon from "~icons/bi/bookmark-fill";
import { useTogglebookMark } from "./queries.ts";

type Props = { slideId: string; bookmarkedByMe: boolean };

export function BookmarkButton({ slideId, bookmarkedByMe }: Props) {
  const bookmark = useTogglebookMark(slideId);

  const pending = useMutationState({
    filters: { mutationKey: ["bookmark", slideId], status: "pending" },
    select: (m) => m.state.variables as boolean,
  });

  const bookmarked = pending.length > 0 ? pending.at(-1)! : bookmarkedByMe;

  return (
    <ActionIcon variant="transparent" color="gray" onClick={() => bookmark.mutate(!bookmarked)}>
      {bookmarked ? <BookmarkFillIcon className="text-accent" /> : <BookmarkIcon />}
    </ActionIcon>
  );
}
