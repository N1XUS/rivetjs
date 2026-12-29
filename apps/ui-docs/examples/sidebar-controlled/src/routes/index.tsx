import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Anchor, House, Inbox } from "lucide";
import { Button } from "@rivetjs/ui/button";
import { AppLayout, useAppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "Sidebar: controlled" };

// #region demo
function ToggleButton() {
  const layout = useAppLayout();
  return (
    <Button id="sbc-toggle" size="sm" variant="secondary" onPress={() => layout.toggle()}>
      Toggle from outside
    </Button>
  );
}

export default function SidebarControlled() {
  const open = signal(true);
  const phoneOpen = signal(false);
  return (
    <AppLayout open={open} phoneOpen={phoneOpen}>
      <Navbar>
        <Sidebar.Trigger id="sbc-trigger" />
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
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
      </Sidebar>
      <AppLayout.Page class="p-6">
        <div class="flex items-center gap-3 text-sm">
          <ToggleButton />
          <span class="max-md:hidden">
            Sidebar is <output id="sbc-state">{open() ? "open" : "closed"}</output>
          </span>
          <span class="md:hidden">
            Menu is <output id="sbc-phone-state">{phoneOpen() ? "open" : "closed"}</output>
          </span>
        </div>
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion
