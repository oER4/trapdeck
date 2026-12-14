import { Alert, Button } from "@mantine/core";

type Props = { onRetry: () => void };

export function ErrorView({ onRetry }: Props) {
  return (
    <Alert color="danger" title="読み込めませんでした">
      通信に失敗しました。時間をおいて、もう一度試してください。
      <div>
        <Button onClick={onRetry} mt="sm" variant="light" color="danger">
          再読み込み
        </Button>
      </div>
    </Alert>
  );
}
