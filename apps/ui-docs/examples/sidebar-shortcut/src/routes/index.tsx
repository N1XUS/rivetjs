import { Icon } from "@rivetjs/kit/icon";
import { Anchor, House, Keyboard } from "lucide";
import { Kbd } from "@rivetjs/ui/kbd";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "Sidebar: keyboard shortcut" };

// #region demo
export default function SidebarShortcut() {
  return (
    <AppLayout toggleShortcut="mod+shift+s">
      <Navbar>
        <Sidebar.Trigger />
        <Navbar.Brand href="#">
          <Icon icon={Anchor} size={16} />
          <span>Harbour</span>
        </Navbar.Brand>
        <AppLayout.Title>Home</AppLayout.Title>
      </Navbar>
      <Sidebar>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.Menu>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton id="ssc-home" href="#home" isCurrent>
                  <Icon icon={House} size={16} />
                  <span>Home</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href="#shortcuts">
                  <Icon icon={Keyboard} size={16} />
                  <span>Shortcuts</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
      </Sidebar>
      <AppLayout.Page class="p-6">
        <p class="flex items-center gap-2 text-sm text-muted">
          <span>Toggle with</span>
          <Kbd>
            <Kbd.Abbr keyValue="command" />
            <Kbd.Abbr keyValue="shift" />
            <Kbd.Content>S</Kbd.Content>
          </Kbd>
        </p>
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion
