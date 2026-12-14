import { Badge, Button, Card, Group, Image, Text } from "@mantine/core";
import { Link } from "react-router";
import type { components } from "api";
import { LikeButton } from "../likes/LikeButton.tsx";

type SlideSummary = components["schemas"]["SlideSummary"];
type Props = { slide: SlideSummary };

const MAX_TAGS = 3;

export function SlideCard({ slide }: Props) {
  const shown = slide.tags.slice(0, MAX_TAGS);
  const rest = slide.tags.length - MAX_TAGS;

  return (
    <Card withBorder>
      <Card.Section>
        <Image
          src={slide.thumbnailUrl}
          fallbackSrc="https://placehold.co/640x360?text=No+Image"
          className="aspect-video"
        />
      </Card.Section>

      <Group justify="space-between" wrap="nowrap" mt="sm">
        <Text fw={700} truncate>
          {slide.title}
        </Text>
        <LikeButton slideId={slide.id} likedByMe={slide.likedByMe} likeCount={slide.likeCount} />
      </Group>

      <Group gap={6} mt="sm" wrap="nowrap" className="overflow-hidden">
        {shown.map((name) => (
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
        {rest > 0 && <Badge variant="outline">+{rest}</Badge>}
      </Group>

      <Button component={Link} to={`/slide/${slide.id}`} mt="sm">
        スライドを見る
      </Button>
    </Card>
  );
}
