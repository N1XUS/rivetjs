import { Icon } from "@rivetjs/kit/icon";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";
import { Anchor } from "lucide";

export const head = { title: "Sidebar: loading skeleton" };

// #region demo
export default function SidebarSkeleton() {
  return (
    <AppLayout>
      <Navbar>
        <Sidebar.Trigger />
        <Navbar.Brand href="#">
          <Icon icon={Anchor} size={16} />
          <span>Harbour</span>
        </Navbar.Brand>
        <AppLayout.Title>Loading</AppLayout.Title>
      </Navbar>
      <Sidebar>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.GroupLabel>Loading</Sidebar.GroupLabel>
            <Sidebar.Menu>
              {[1, 2, 3, 4, 5].map(() => (
                <Sidebar.MenuItem>
                  <Sidebar.MenuSkeleton showIcon />
                </Sidebar.MenuItem>
              ))}
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
      </Sidebar>
      <AppLayout.Page class="p-6">
        <h1 class="text-xl font-semibold">Loading</h1>
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion
