import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Anchor, House, Inbox, Settings } from "lucide";
import { Button } from "@rivetjs/ui/button";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "Sidebar: variants and side" };

// #region demo
export default function SidebarVariants() {
  const variant = signal<"plain" | "cards" | "inset">("plain");
  const side = signal<"left" | "right">("left");
  return (
    <AppLayout variant={variant()} side={side()} scrollMode="content">
      <Navbar>
        <Sidebar.Trigger />
        <Navbar.Brand href="#home">
          <Icon icon={Anchor} size={16} />
          <span>Harbour</span>
        </Navbar.Brand>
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
      <AppLayout.Page class="px-4 py-6 md:px-6">
        <div class="flex flex-wrap items-center gap-2">
          <Button id="sbv-plain" size="sm" variant="secondary" onPress={() => variant.set("plain")}>
            plain
          </Button>
          <Button id="sbv-cards" size="sm" variant="secondary" onPress={() => variant.set("cards")}>
            cards
          </Button>
          <Button id="sbv-inset" size="sm" variant="secondary" onPress={() => variant.set("inset")}>
            inset
          </Button>
          <Button id="sbv-side" size="sm" variant="tertiary" onPress={() => side.set(side() === "left" ? "right" : "left")}>
            Switch side
          </Button>
        </div>
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion
