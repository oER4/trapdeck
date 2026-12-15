import { AppShell, Drawer, NavLink } from "@mantine/core"; // ← Drawer を足す
import { useDisclosure } from "@mantine/hooks";
import { Link, Outlet } from "react-router";
import HomeIcon from "~icons/akar-icons/home-alt1";
import BookmarkListIcon from "~icons/andrsrxn/calendar-list";
import UploadIcon from "~icons/ant-design/upload-outlined";
import { AppHeader } from "../components/AppHeader.tsx";
import { ScrollToTop } from "../components/ScrollToTop.tsx";

export function RootLayout() {
  const [opened, { toggle, close }] = useDisclosure();

  return (
    <AppShell header={{ height: 80 }}>
      <AppShell.Header>
        <AppHeader opened={opened} onToggle={toggle} />
      </AppShell.Header>

      <Drawer
        opened={opened}
        onClose={close}
        size={360}
        withCloseButton={false}
        zIndex={99}
        styles={{ body: { paddingTop: 80 } }}
      >
        <NavLink
          component={Link}
          to="/"
          label="ホーム画面に移動する"
          leftSection={<HomeIcon className="size-6" />}
          onClick={close}
        />
        <NavLink
          component={Link}
          to="/bookmark"
          label="ブックマークしたスライド一覧を見る"
          leftSection={<BookmarkListIcon className="size-6" />}
          onClick={close}
        />
        <NavLink
          component={Link}
          to="/upload"
          label="スライドをアップロードする"
          leftSection={<UploadIcon className="size-6" />}
          onClick={close}
        />
      </Drawer>

      <AppShell.Main>
        <Outlet />
        <ScrollToTop />
      </AppShell.Main>
    </AppShell>
  );
}
