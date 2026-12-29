// The edge of a menu on a resumed page: `#sr` with a menu `#sr-menu` between 200 and 400 px, icons when shut. The width while it is pulled
// is in `#sr-width`, the one it was let go at in `#sr-end`, openings and closings in `#sr-log`. Trigger `#sr-trigger`.
import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { House, Inbox } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "Sidebar resize" };

export default function SidebarResizeStories() {
  const log = signal("");
  const width = signal("");
  const end = signal("");
  return (
    <AppLayout
      id="sr"
      onOpenChange={(isOpen) => log.set(log() + (isOpen ? "o" : "c"))}
      onMenuWidthChange={(pixels, isEnd) => {
        width.set(String(Math.round(pixels)));
        if (isEnd) end.set(String(Math.round(pixels)));
      }}
    >
      <Navbar>
        <Sidebar.Trigger id="sr-trigger" />
      </Navbar>
      <Sidebar id="sr-menu" resizable minWidth={200} maxWidth={400}>
        <Sidebar.Content>
          <Sidebar.Menu>
            <Sidebar.MenuItem>
              <Sidebar.MenuButton id="sr-home" href="#home" isCurrent>
                <Icon icon={House} />
                <span>Home</span>
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
            <Sidebar.MenuItem>
              <Sidebar.MenuButton href="#inbox">
                <Icon icon={Inbox} />
                <span>Inbox</span>
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
          </Sidebar.Menu>
        </Sidebar.Content>
      </Sidebar>
      <AppLayout.Page id="sr-page" class="p-4">
        <output id="sr-width">{width()}</output> <output id="sr-end">{end()}</output> <output id="sr-log">{log()}</output>
      </AppLayout.Page>
    </AppLayout>
  );
}
