import type { ReactNode } from "react";
import { Badge, Group } from "@mantine/core";
import { Link } from "react-router";

type Props = {
  tags: string[];
  /** 指定したら、それより多い分を「+N」にまとめる。省略すると全部並べる */
  max?: number;
  /** 末尾に足すもの（詳細画面の「＋」ボタンなど） */
  children?: ReactNode;
  /** 外側の余白など、置く場所ごとの指定 */
  className?: string;
};

export function TagList({ tags, max, children, className }: Props) {
  const shown = max === undefined ? tags : tags.slice(0, max);
  const rest = tags.length - shown.length;

  return (
    <Group
      gap={6}
      wrap={max === undefined ? "wrap" : "nowrap"}
      className={`overflow-hidden ${className ?? ""}`}
    >
      {shown.map((name) => (
        <Badge
          key={name}
          component={Link}
          to={`/tags/${encodeURIComponent(name)}`}
          variant="light"
          tt="none"
          className="bg-accent-subtle text-accent-subtle-fg"
        >
          {name}
        </Badge>
      ))}
      {rest > 0 && (
        <Badge variant="outline" className="border-line text-fg-muted">
          +{rest}
        </Badge>
      )}
      {children}
    </Group>
  );
}
