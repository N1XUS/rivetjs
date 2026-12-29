import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Anchor, CreditCard, ExternalLink, Globe, House } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "Sidebar: client-side routing" };

// #region demo
export default function SidebarRouting() {
  // Stand-in for a router's location; with @rivetjs/router you can omit `navigate`.
  const path = signal("/");
  return (
    <AppLayout navigate={(href) => path.set(href)}>
      <Navbar>
        <Sidebar.Trigger />
        <Navbar.Brand href="#">
          <Icon icon={Anchor} size={16} />
          <span>Harbour</span>
        </Navbar.Brand>
      </Navbar>
      <Sidebar>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.Menu>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href="/" isCurrent={() => path() === "/"}>
                  <Icon icon={House} size={16} />
                  <span>Home</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton id="srt-billing" href="/billing" isCurrent={() => path() === "/billing"}>
                  <Icon icon={CreditCard} size={16} />
                  <span>Billing</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton id="srt-legacy" href="/legacy" forceReload>
                  <Icon icon={Globe} size={16} />
                  <span>Legacy app</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton id="srt-status" href="https://status.example.com/">
                  <Icon icon={ExternalLink} size={16} />
                  <span>Status page</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
      </Sidebar>
      <AppLayout.Page class="p-6">
        <p class="text-sm text-muted">
          Path: <code id="srt-path">{path()}</code>
        </p>
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion
