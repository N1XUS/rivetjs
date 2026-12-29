import { Icon } from "@rivetjs/kit/icon";
import { Anchor, Bell, Users } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "Sidebar: right side" };

// #region demo
export default function SidebarRight() {
  return (
    <AppLayout side="right" variant="cards">
      <Navbar>
        <Navbar.Brand href="#home">
          <Icon icon={Anchor} size={16} />
          <span>Harbour</span>
        </Navbar.Brand>
        <AppLayout.Title>Document</AppLayout.Title>
        <Navbar.Spacer />
        <Navbar.Label>Details panel</Navbar.Label>
        <Sidebar.Trigger id="sr-trigger" />
      </Navbar>
      <Sidebar>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.GroupLabel>Details</Sidebar.GroupLabel>
            <Sidebar.Menu>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href="#members">
                  <Icon icon={Users} size={16} />
                  <span>Members</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href="#activity">
                  <Icon icon={Bell} size={16} />
                  <span>Activity</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
      </Sidebar>
      <AppLayout.Page class="p-6">
        <h1 class="text-xl font-semibold">Document</h1>
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion
