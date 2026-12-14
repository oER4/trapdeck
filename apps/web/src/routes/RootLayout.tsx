import { AppShell, NavLink } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { Link, Outlet } from "react-router";
import HomeIcon from "~icons/akar-icons/home-alt1";
import BookmarkListIcon from "~icons/andrsrxn/calendar-list";
import UploadIcon from "~icons/ant-design/upload-outlined";
import { AppHeader } from "../components/AppHeader";
import { ScrollToTop } from "../components/ScrollToTop";
export function RootLayout() {
  const [opened, { toggle }] = useDisclosure();
  return (
    <AppShell
      header={{ height: 80 }}
      navbar={{ width: 449, breakpoint: "sm", collapsed: { mobile: !opened, desktop: !opened } }}
    >
      <AppShell.Header>
        <AppHeader opened={opened} onToggle={toggle} />
      </AppShell.Header>

      <AppShell.Navbar>
        <NavLink
          component={Link}
          to="/"
          label="ホーム画面に移動する"
          leftSection={<HomeIcon className="size-6" />}
        />
        <NavLink
          component={Link}
          to="/bookmark"
          label="ブックマークしたスライド一覧を見る"
          leftSection={<BookmarkListIcon className="size-6" />}
        />
        <NavLink
          component={Link}
          to="/upload"
          label="スライドをアップロードする"
          leftSection={<UploadIcon className="size-6" />}
        />
      </AppShell.Navbar>

      <AppShell.Main>
        <Outlet />
        <ScrollToTop />
      </AppShell.Main>
    </AppShell>
  );
}
