import { Avatar, Burger, Group, Text } from "@mantine/core";
import { Link } from "react-router";
import LogoIcon from "~icons/fluent/slide-record-24-filled";
import { useMe } from "../features/auth/queries.ts";

type Props = { opened: boolean; onToggle: () => void };

export function AppHeader({ opened, onToggle }: Props) {
  const { data } = useMe();

  return (
    <Group justify="space-between" className="h-full px-6">
      <Group>
        <Burger opened={opened} onClick={onToggle} />

        <Link to="/" className="flex items-center gap-2">
          <LogoIcon className="size-12 text-accent" />
          <Text>traPDeck</Text>
        </Link>
      </Group>

      {data && (
        <Link to={`/decks/${data.user.username}`} className="flex items-center gap-3">
          <Avatar src={`https://q.trap.jp/api/v3/public/icon/${data.user.username}`} />
          <Text>{data.user.username}</Text>
        </Link>
      )}
    </Group>
  );
}
