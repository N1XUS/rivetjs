import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Anchor, BookOpen, LayoutDashboard, Plus, Rocket, Star, Users } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "Sidebar: groups" };

// #region demo
export default function SidebarGroups() {
  const current = signal("dashboard");
  const item = (id: string, label: string, icon: typeof Star, closesPhone = true) => (
    <Sidebar.MenuItem>
      <Sidebar.MenuButton id={"sg-" + id} href={"#" + id} closeMobileOnAction={closesPhone} isCurrent={() => current() === id} onPress={() => current.set(id)}>
        <Icon icon={icon} size={16} />
        <span>{label}</span>
      </Sidebar.MenuButton>
    </Sidebar.MenuItem>
  );
  return (
    <AppLayout>
      <Navbar>
        <Sidebar.Trigger />
        <Navbar.Brand href="#">
          <Icon icon={Anchor} size={16} />
          <span>Harbour</span>
        </Navbar.Brand>
        <AppLayout.Title>Platform</AppLayout.Title>
      </Navbar>
      <Sidebar>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.GroupLabel>Platform</Sidebar.GroupLabel>
            <Sidebar.Menu>
              {item("dashboard", "Dashboard", LayoutDashboard)}
              {item("deploys", "Deploys", Rocket)}
              {item("team", "Team", Users)}
            </Sidebar.Menu>
          </Sidebar.Group>
          <Sidebar.Group>
            <Sidebar.GroupLabel>Resources</Sidebar.GroupLabel>
            <Sidebar.GroupAction aria-label="Add resource">
              <Icon icon={Plus} size={16} />
            </Sidebar.GroupAction>
            <Sidebar.Menu>{item("docs", "Documentation", BookOpen)}</Sidebar.Menu>
          </Sidebar.Group>
          <Sidebar.Group atEnd>
            <Sidebar.GroupLabel>Pinned</Sidebar.GroupLabel>
            <Sidebar.Menu>{item("starred", "Starred", Star, false)}</Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
      </Sidebar>
      <AppLayout.Page class="p-6">
        <p class="text-sm text-muted">Current: {current()}</p>
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion
