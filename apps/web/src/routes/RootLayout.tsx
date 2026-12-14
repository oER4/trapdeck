import { useMe } from "../features/auth/queries.ts";
import { Outlet } from "react-router";
export function RootLayout() {
  const { data, isPending, isError } = useMe();

  if (isPending) return <p>Loading</p>;
  if (isError) return <p>Error</p>;

  return (
    <>
      <p>
        {data.user.username}
        <Outlet />
      </p>
    </>
  );
}
