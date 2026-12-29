import { Icon } from "@rivetjs/kit/icon";
import { Anchor, Calendar, House, Inbox, Search, Settings } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "Sidebar" };

const items = [
  { title: "Home", url: "#home", icon: House },
  { title: "Inbox", url: "#inbox", icon: Inbox },
  { title: "Calendar", url: "#calendar", icon: Calendar },
  { title: "Search", url: "#search", icon: Search },
  { title: "Settings", url: "#settings", icon: Settings },
];

// #region demo
export default function SidebarBasic() {
  return (
    <AppLayout>
      <Navbar>
        <Sidebar.Trigger id="sbb-trigger" />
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
              {items.map((item) => (
                <Sidebar.MenuItem>
                  <Sidebar.MenuButton href={item.url} isCurrent={item.title === "Home"}>
                    <Icon icon={item.icon} size={16} />
                    <span>{item.title}</span>
                  </Sidebar.MenuButton>
                </Sidebar.MenuItem>
              ))}
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
      </Sidebar>
      <AppLayout.Page class="p-6">
        <h1 class="text-xl font-semibold">Home</h1>
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion
