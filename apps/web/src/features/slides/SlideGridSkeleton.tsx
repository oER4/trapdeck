import { Card, Group, Skeleton } from "@mantine/core";

export function SlideGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <Card key={i} withBorder>
          <Card.Section>
            <Skeleton className="aspect-video" radius={0} />
          </Card.Section>
          <Group justify="space-between" wrap="nowrap" mt="sm">
            <Skeleton height={16} width="60%" radius={0} />
            <Group gap={4} wrap="nowrap">
              <Skeleton height={24} width={64} />
              <Skeleton height={24} width={64} />
            </Group>
          </Group>
          <Group gap={6} mt="sm" wrap="nowrap" className="overflow-hidden">
            <Skeleton height={20} width={60} />
          </Group>
          <Skeleton height={36} mt="sm" />
        </Card>
      ))}
    </div>
  );
}
