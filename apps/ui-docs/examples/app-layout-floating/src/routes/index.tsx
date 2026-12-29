import { Icon } from "@rivetjs/kit/icon";
import { Folder, House, Inbox, Search, Settings, Waypoints } from "lucide";
import { Avatar } from "@rivetjs/ui/avatar";
import { Button } from "@rivetjs/ui/button";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "AppLayout: Cards" };

const LINKS = [
  { label: "Overview", icon: House },
  { label: "Inbox", icon: Inbox },
  { label: "Projects", icon: Folder },
  { label: "Settings", icon: Settings },
];

function AppSidebar() {
  return (
    <Sidebar>
      <Sidebar.Content>
        <Sidebar.Group>
          <Sidebar.GroupLabel>Workspace</Sidebar.GroupLabel>
          <Sidebar.Menu>
            {LINKS.map((link, i) => (
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href="#" isCurrent={i === 0}>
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

const UPDATES = [
  { project: "Website relaunch", note: "Landing page copy approved, pictures still missing", day: "Today" },
  { project: "Spring catalogue", note: "Sent to print, proofs arrive on Thursday", day: "Today" },
  { project: "Booking app", note: "Calendar sync works on Android, iPhone is next", day: "Yesterday" },
  { project: "Office move", note: "New lease signed, keys on the first of March", day: "Monday" },
  { project: "Customer survey", note: "212 answers so far, closes on Sunday", day: "Monday" },
  { project: "Newsletter", note: "The April issue needs a main story", day: "12 Feb" },
];

function Page() {
  return (
    <div class="p-6">
      <h1 class="text-xl font-semibold">Overview</h1>
      <ul class="mt-3 divide-y divide-separator text-sm">
        {UPDATES.map((update) => (
          <li class="flex gap-4 py-3.5">
            <div class="min-w-0 flex-1">
              <p class="font-medium">{update.project}</p>
              <p class="text-muted">{update.note}</p>
            </div>
            <span class="shrink-0 text-muted">{update.day}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// #region demo
export function AppLayoutFloating() {
  return (
    <AppLayout id="app-layout-floating" variant="cards">
      <Navbar>
        <Sidebar.Trigger id="app-layout-floating-trigger" />
        <Navbar.Brand>
          <Icon icon={Waypoints} size={16} />
          <span>Tracker</span>
        </Navbar.Brand>
        <AppLayout.Title>Overview</AppLayout.Title>
        <Navbar.Spacer />
        <Button variant="ghost" size="sm" isIconOnly aria-label="Search">
          <Icon icon={Search} size={16} />
        </Button>
        <Avatar size="sm">
          <Avatar.Fallback name="Mira Rossi" />
        </Avatar>
      </Navbar>
      <AppSidebar />
      <AppLayout.Page>
        <Page />
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion

export default function Demo() {
  return <AppLayoutFloating />;
}
