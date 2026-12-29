import { Icon } from "@rivetjs/kit/icon";
import { Anchor, Calendar, House, Inbox, Settings } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "Sidebar: collapsible to icons" };

// #region demo
export default function SidebarIcon() {
  return (
    <AppLayout collapsible="icon">
      <Navbar>
        <Sidebar.Trigger id="sbi-trigger" />
        <Navbar.Brand href="#">
          <Icon icon={Anchor} size={16} />
          <span>Harbour</span>
        </Navbar.Brand>
        <AppLayout.Title>Home</AppLayout.Title>
      </Navbar>
      <Sidebar>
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
                <Sidebar.MenuButton id="sbi-inbox" href="#inbox">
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
        <p class="mt-2 text-sm text-muted">Fold the menu, then rest on an icon: its name comes out beside it.</p>
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion
