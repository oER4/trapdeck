import { Button, Stack, Text, Title } from "@mantine/core";
import { Link } from "react-router";
import WarningIcon from "~icons/bi/exclamation-triangle";

export function NotFound() {
  return (
    <Stack
      align="center"
      justify="center"
      gap="md"
      className="min-h-[calc(100vh-80px)] px-6 text-center"
    >
      <WarningIcon className="size-24 text-fg-muted" />
      <Title order={1}>404 Not Found</Title>
      <Text className="text-fg-secondary">
        ページが見つかりません。URL が間違っているか、スライドが削除された可能性があります。
      </Text>
      <Button component={Link} to="/" mt="sm">
        ホームに戻る
      </Button>
    </Stack>
  );
}
