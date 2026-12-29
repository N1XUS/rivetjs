// AppLayout on a resumed page that scrolls as a document: `#al` with a bar (`#al-menu-trigger`, `#al-aside-trigger`), a menu with an
// edge that can be pulled (`#al-home`, `#al-inbox`), a page `#al-main` of 1500 px and an aside `#al-aside` with an edge of its own
// (`#al-fact`, a button in it). Shortcut of the aside Mod+Shift+E; `#al-log` notes every change of the aside.
import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { House, Inbox } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Aside } from "@rivetjs/ui/aside";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "AppLayout" };

export default function AppLayoutStories() {
  const log = signal("");
  return (
    <AppLayout id="al" asideToggleShortcut="mod+shift+e" onAsideOpenChange={(isOpen) => log.set(log() + (isOpen ? "o" : "c"))}>
      <Navbar id="al-bar">
        <Sidebar.Trigger id="al-menu-trigger" />
        <AppLayout.Title>Dashboard</AppLayout.Title>
        <Navbar.Spacer />
        <Aside.Trigger id="al-aside-trigger" />
      </Navbar>
      <Sidebar id="al-menu" resizable>
        <Sidebar.Content>
          <Sidebar.Menu>
            <Sidebar.MenuItem>
              <Sidebar.MenuButton id="al-home" href="#home" isCurrent>
                <Icon icon={House} />
                <span>Home</span>
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
            <Sidebar.MenuItem>
              <Sidebar.MenuButton id="al-inbox" href="#inbox">
                <Icon icon={Inbox} />
                <span>Inbox</span>
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
          </Sidebar.Menu>
        </Sidebar.Content>
      </Sidebar>
      <AppLayout.Page id="al-main" class="p-6">
        <span id="al-log">{log()}</span>
        <button id="al-page-button">In the page</button>
        <p class="h-[1500px]">Main content</p>
      </AppLayout.Page>
      <Aside id="al-aside" resizable>
        <button id="al-fact">Fact</button>
      </Aside>
    </AppLayout>
  );
}
