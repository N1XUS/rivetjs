import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Anchor, Calendar, House, Inbox, Settings } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "Sidebar: resizable" };

// #region demo
export default function SidebarResizable() {
  const width = signal(240);
  return (
    <AppLayout menuWidth={240} onMenuWidthChange={(pixels) => width.set(Math.round(pixels))}>
      <Navbar>
        <Sidebar.Trigger id="sbr-trigger" />
        <Navbar.Brand href="#">
          <Icon icon={Anchor} size={16} />
          <span>Harbour</span>
        </Navbar.Brand>
        <AppLayout.Title>Home</AppLayout.Title>
      </Navbar>
      <Sidebar resizable minWidth={192} maxWidth={384}>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.GroupLabel>Application</Sidebar.GroupLabel>
            <Sidebar.Menu>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href="#home" isCurrent>
                  <Icon icon={House} size={16} />
                  <span>Home</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href="#inbox">
                  <Icon icon={Inbox} size={16} />
                  <span>Inbox</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href="#calendar">
                  <Icon icon={Calendar} size={16} />
                  <span>Calendar</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href="#settings">
                  <Icon icon={Settings} size={16} />
                  <span>Settings</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
      </Sidebar>
      <AppLayout.Page class="p-6">
        <h1 class="text-xl font-semibold">Home</h1>
        <p class="mt-2 max-w-prose text-sm text-muted">
          Drag the edge of the menu (<output id="sbr-width">{width()}px</output>), or focus it and use the arrow keys. Pulled narrow it folds to icons, a
          double-click brings the usual width back.
        </p>
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion
