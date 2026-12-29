// A shell with its menu on the right, and the name of the app before the name of the page.
import { Icon } from "@rivetjs/kit/icon";
import { House, Wheat } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "AppLayout right" };

export default function AppLayoutRightStories() {
  return (
    <AppLayout id="al" side="right">
      <Navbar id="al-bar">
        <Navbar.Brand href="#home">
          <Icon icon={Wheat} id="al-logo" />
          <span id="al-app-name">Harbour Bakery</span>
        </Navbar.Brand>
        <AppLayout.Title id="al-title">Orders</AppLayout.Title>
        <Navbar.Spacer />
        <Sidebar.Trigger id="al-menu-trigger" />
      </Navbar>
      <Sidebar id="al-menu">
        <Sidebar.Content>
          <Sidebar.Menu>
            <Sidebar.MenuItem>
              <Sidebar.MenuButton id="al-home" href="#home" isCurrent>
                <Icon icon={House} />
                <span>Home</span>
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
          </Sidebar.Menu>
        </Sidebar.Content>
      </Sidebar>
      <AppLayout.Page id="al-main" class="p-6">
        <h1>Orders</h1>
        <p class="h-[1500px]">Main content</p>
      </AppLayout.Page>
    </AppLayout>
  );
}
