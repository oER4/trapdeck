import type { ReactNode } from "react";
import { Badge, CloseButton, Group } from "@mantine/core";
import { Link } from "react-router";

type Props = {
  tags: string[];
  /** 指定したら、それより多い分を「+N」にまとめる。省略すると全部並べる */
  max?: number;
  /** 末尾に足すもの（詳細画面の「＋」ボタンなど） */
  children?: ReactNode;
  /** 外側の余白など、置く場所ごとの指定 */
  className?: string;
  /** 渡すと、各タグに「×」ボタンが付く（詳細画面で投稿者がタグを外す用） */
  onRemove?: (name: string) => void;
  /** onRemove の処理中など、「×」を押せないようにする */
  removeDisabled?: boolean;
};

const badgeClass = "bg-accent-subtle text-accent-subtle-fg";

export function TagList({ tags, max, children, className, onRemove, removeDisabled }: Props) {
  const shown = max === undefined ? tags : tags.slice(0, max);
  const rest = tags.length - shown.length;

  return (
    <Group
      gap={6}
      wrap={max === undefined ? "wrap" : "nowrap"}
      className={`overflow-hidden ${className ?? ""}`}
    >
      {shown.map((name) =>
        onRemove ? (
          // リンクの中にボタンは置けないので、Badge 自体は span にして、名前だけをリンクにする
          <Badge
            key={name}
            variant="light"
            tt="none"
            className={badgeClass}
            pr={2}
            rightSection={
              <CloseButton
                size="xs"
                variant="transparent"
                className="text-accent-subtle-fg"
                onClick={() => onRemove(name)}
                disabled={removeDisabled}
                aria-label={`タグ「${name}」を外す`}
              />
            }
          >
            <Link to={`/tags/${encodeURIComponent(name)}`}>{name}</Link>
          </Badge>
        ) : (
          <Badge
            key={name}
            component={Link}
            to={`/tags/${encodeURIComponent(name)}`}
            variant="light"
            tt="none"
            className={badgeClass}
          >
            {name}
          </Badge>
        ),
      )}
      {rest > 0 && (
        <Badge variant="outline" className="border-line text-fg-muted">
          +{rest}
        </Badge>
      )}
      {children}
    </Group>
  );
}
