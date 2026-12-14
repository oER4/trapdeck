import { Button, Card, Image, Text } from "@mantine/core";
import { Link } from "react-router";
import type { components } from "api";

type SlideSummary = components["schemas"]["SlideSummary"];
type Props = { slide: SlideSummary };

export function SlideCard({ slide }: Props) {
  return (
    <Card withBorder>
      <Card.Section>
        <Image
          src={slide.thumbnailUrl}
          fallbackSrc="https://placehold.co/640x360?text=No+Image"
          className="aspect-video"
        />
      </Card.Section>
      <Text fw={700} mt="sm">
        {slide.title}
      </Text>
      <Button component={Link} to={`/slide/${slide.id}`} mt="sm">
        スライドを見る
      </Button>
    </Card>
  );
}
