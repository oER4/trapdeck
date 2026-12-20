import { Group, SegmentedControl, type SegmentedControlProps } from "@mantine/core";
import type { components } from "api";
import GlobeIcon from "~icons/bi/globe";
import LockIcon from "~icons/bi/lock";

export type Visibility = components["schemas"]["Visibility"];

const label = (icon: React.ReactNode, text: string) => (
  <Group gap={6} wrap="nowrap" justify="center">
    {icon}
    <span>{text}</span>
  </Group>
);

const data = [
  { value: "public", label: label(<GlobeIcon />, "Public") },
  { value: "private", label: label(<LockIcon />, "Only me") },
] satisfies { value: Visibility; label: React.ReactNode }[];

type Props = Omit<SegmentedControlProps, "data" | "value" | "onChange"> & {
  value: Visibility;
  onChange: (value: Visibility) => void;
};

/** スライドの公開範囲（Public / Only me）を切り替える */
export function VisibilityControl({ value, onChange, ...rest }: Props) {
  return (
    <SegmentedControl
      {...rest}
      data={data}
      value={value}
      onChange={(v) => onChange(v as Visibility)}
    />
  );
}

/** 公開範囲の説明。Upload と詳細ページで同じ文言を使う */
export const visibilityHint = (v: Visibility) =>
  v === "public" ? "部員のみんなに公開されます" : "自分だけが見られます。一覧や検索にも出ません";
