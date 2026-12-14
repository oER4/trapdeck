import { Button } from "@mantine/core";
import { useMutationState } from "@tanstack/react-query";
import HeartIcon from "~icons/bi/heart";
import HeartFillIcon from "~icons/bi/heart-fill";
import { useToggleLike } from "./queries.ts";

type Props = { slideId: string; likedByMe: boolean; likeCount: number };

export function LikeButton({ slideId, likedByMe, likeCount }: Props) {
  const like = useToggleLike(slideId);

  const pending = useMutationState({
    filters: { mutationKey: ["like", slideId], status: "pending" },
    select: (m) => m.state.variables as boolean,
  });

  const liked = pending.length > 0 ? pending.at(-1)! : likedByMe;
  const count = liked === likedByMe ? likeCount : liked ? likeCount + 1 : likeCount - 1;

  return (
    <Button
      variant="transparent"
      color="gray"
      size="compact-sm"
      leftSection={liked ? <HeartFillIcon className="text-danger" /> : <HeartIcon />}
      onClick={() => like.mutate(!liked)}
    >
      {count}
    </Button>
  );
}
