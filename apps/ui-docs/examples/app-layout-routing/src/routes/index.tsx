import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { CreditCard, House, Users, Waypoints } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "AppLayout: Client-side routing" };

const PAGES = [
  { href: "/", label: "Overview", note: "Three projects are due this week.", icon: House },
  { href: "/team", label: "Team", note: "Eight people, two of them away until Monday.", icon: Users },
  { href: "/billing", label: "Billing", note: "The next invoice comes on the first of March.", icon: CreditCard },
];

// #region demo
export function AppLayoutRouting() {
  // Stand-in for a router's location. With @rivetjs/router, omit `navigate`: links route through the router already.
  const path = signal("/");
  const current = () => PAGES.find((page) => page.href === path()) ?? PAGES[0]!;
  return (
    <AppLayout id="app-layout-routing" navigate={(href) => path.set(href)}>
      <Navbar>
        <Sidebar.Trigger id="alr-trigger" />
        <Navbar.Brand href="#">
          <Icon icon={Waypoints} size={16} />
          <span>Tracker</span>
        </Navbar.Brand>
        <Navbar.Label>
          <code id="alr-path">{path()}</code>
        </Navbar.Label>
      </Navbar>
      <Sidebar>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.Menu>
              {PAGES.map((page) => (
                <Sidebar.MenuItem>
                  <Sidebar.MenuButton id={`alr-${page.label.toLowerCase()}`} href={page.href} isCurrent={() => path() === page.href}>
                    <Icon icon={page.icon} size={16} />
                    <span>{page.label}</span>
                  </Sidebar.MenuButton>
                </Sidebar.MenuItem>
              ))}
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
      </Sidebar>
      <AppLayout.Page class="gap-3 p-6">
        <h1 id="alr-title" class="text-xl font-semibold">
          {current().label}
        </h1>
        <p class="text-sm text-muted">{current().note}</p>
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion

export default function Demo() {
  return <AppLayoutRouting />;
}
