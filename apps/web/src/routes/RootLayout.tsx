import { useMe } from "../features/auth/queries.ts";
import { Outlet } from "react-router";
import { Button } from "@mantine/core";
export function RootLayout() {
  const { data, isPending, isError } = useMe();

  if (isPending) return <p>Loading</p>;
  if (isError) return <p>Error</p>;

  return (
    <>
      <p>
        {data.user.username}
        <Outlet />
        <Button className="m-8">テスト</Button>
      </p>
    </>
  );
}
