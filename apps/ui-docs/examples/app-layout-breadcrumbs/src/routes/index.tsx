import { Icon } from "@rivetjs/kit/icon";
import { Compass, Folder, House, ListTodo, Settings } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Breadcrumbs } from "@rivetjs/ui/breadcrumbs";
import { Button } from "@rivetjs/ui/button";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "AppLayout: With breadcrumbs" };

const LINKS = [
  { label: "Home", icon: House },
  { label: "Projects", icon: Folder },
  { label: "My tasks", icon: ListTodo },
  { label: "Settings", icon: Settings },
];

function AppSidebar() {
  return (
    <Sidebar>
      <Sidebar.Content>
        <Sidebar.Group>
          <Sidebar.Menu>
            {LINKS.map((link) => (
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href="#" isCurrent={link.label === "Projects"}>
                  <Icon icon={link.icon} size={16} />
                  <span>{link.label}</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            ))}
          </Sidebar.Menu>
        </Sidebar.Group>
      </Sidebar.Content>
    </Sidebar>
  );
}

// #region demo
export function AppLayoutBreadcrumbs() {
  return (
    <AppLayout id="app-layout-breadcrumbs">
      <Navbar>
        <Sidebar.Trigger id="alb-trigger" />
        <Navbar.Brand name="open">
          <Icon icon={Compass} size={16} />
          <span>Planwise</span>
        </Navbar.Brand>
        <Breadcrumbs id="alb-crumbs" class="min-w-0 flex-1">
          <Breadcrumbs.Item href="#" class="max-sm:hidden">
            Projects
          </Breadcrumbs.Item>
          <Breadcrumbs.Item href="#" class="max-sm:hidden">
            Website relaunch
          </Breadcrumbs.Item>
          <Breadcrumbs.Item href="#">Sprint 14</Breadcrumbs.Item>
          <Breadcrumbs.Item>Landing page copy</Breadcrumbs.Item>
        </Breadcrumbs>
        <Button size="sm" variant="secondary">
          Share
        </Button>
      </Navbar>
      <AppSidebar />
      <AppLayout.Page class="gap-3 p-6">
        <h1 class="text-xl font-semibold">Landing page copy</h1>
        <p class="text-sm text-muted">Sprint 14, due Friday</p>
        <p class="max-w-prose text-sm">
          One sentence says what the product does, one says who it is for. Prices stand on the page itself, so nobody has to ask for them.
        </p>
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion

export default function Demo() {
  return <AppLayoutBreadcrumbs />;
}
