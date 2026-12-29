import { Icon } from "@rivetjs/kit/icon";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Aside } from "@rivetjs/ui/aside";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";
import { Flower2, House, Leaf, Sprout } from "lucide";

export const head = { title: "AppLayout: Your own look" };

const LINKS = [
  { id: "home", label: "Garden", icon: House },
  { id: "beds", label: "Beds", icon: Sprout },
  { id: "plants", label: "Plants", icon: Leaf },
];

// #region demo
export function GardenLayout() {
  return (
    <AppLayout id="acs" variant="cards" class="[--shell-frame:20px] [--shell-ground:var(--surface-secondary)] [--shell-row:40px]">
      <Navbar>
        <Sidebar.Trigger id="acs-trigger" />
        <Navbar.Brand class="text-accent">
          <Icon icon={Flower2} size={22} />
          <span>Allotment</span>
        </Navbar.Brand>
        <Navbar.Spacer />
        <Aside.Trigger />
      </Navbar>
      <Sidebar>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.Menu>
              {LINKS.map((link, i) => (
                <Sidebar.MenuItem>
                  <Sidebar.MenuButton id={`acs-${link.id}`} href={`#${link.id}`} isCurrent={i === 0} class="font-medium aria-[current=page]:text-accent">
                    <Icon icon={link.icon} size={18} />
                    <span>{link.label}</span>
                  </Sidebar.MenuButton>
                </Sidebar.MenuItem>
              ))}
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
      </Sidebar>
      <AppLayout.Page class="p-6">
        <h1 class="text-2xl font-semibold">Garden</h1>
        <p class="mt-1 text-muted">Six beds, two of them empty until March.</p>
      </AppLayout.Page>
      <Aside aria-label="Today" class="text-sm">
        <h2 class="font-semibold text-accent">Today</h2>
        <p class="mt-2 text-muted">Water the seedlings before noon.</p>
      </Aside>
    </AppLayout>
  );
}
// #endregion

export default function Demo() {
  return <GardenLayout />;
}
