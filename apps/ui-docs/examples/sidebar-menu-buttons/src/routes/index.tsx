import { Icon } from "@rivetjs/kit/icon";
import { Anchor, ChartLine, House, Inbox, Settings } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "Sidebar: menu button sizes and outline" };

// #region demo
export default function SidebarMenuButtons() {
  return (
    <AppLayout>
      <Navbar>
        <Sidebar.Trigger />
        <Navbar.Brand href="#">
          <Icon icon={Anchor} size={16} />
          <span>Harbour</span>
        </Navbar.Brand>
        <AppLayout.Title>Default</AppLayout.Title>
      </Navbar>
      <Sidebar>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.GroupLabel>Sizes</Sidebar.GroupLabel>
            <Sidebar.Menu>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton size="sm" href="#small">
                  <Icon icon={Inbox} size={16} />
                  <span>Small</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton id="sbm-current" href="#default" isCurrent>
                  <Icon icon={House} size={16} />
                  <span>Default (current)</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton size="lg" href="#large">
                  <Icon icon={ChartLine} size={16} />
                  <div class="flex flex-col">
                    <span class="font-medium">Large</span>
                    <span class="text-xs text-muted">Two lines fit</span>
                  </div>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            </Sidebar.Menu>
          </Sidebar.Group>
          <Sidebar.Separator />
          <Sidebar.Group>
            <Sidebar.GroupLabel>Outline</Sidebar.GroupLabel>
            <Sidebar.Menu>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton variant="outline" href="#settings">
                  <Icon icon={Settings} size={16} />
                  <span>Settings</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
      </Sidebar>
      <AppLayout.Page class="p-6">
        <h1 class="text-xl font-semibold">Default</h1>
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion
