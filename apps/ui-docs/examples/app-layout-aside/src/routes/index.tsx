import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { For } from "@rivetjs/runtime/dom";
import { BookOpen, Building2, CalendarDays, Globe, Waypoints } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Aside } from "@rivetjs/ui/aside";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "AppLayout: With aside" };

const PROJECTS = [
  {
    name: "Website relaunch",
    icon: Globe,
    owner: "Design team",
    due: "Friday, 20 February",
    budget: "€14,200 of €18,000",
    updates: [
      { note: "Landing page copy approved, pictures still missing", day: "Today" },
      { note: "Old addresses lead to the new pages", day: "Yesterday" },
      { note: "Contact form sends to the support inbox", day: "Monday" },
      { note: "Colors and type settled with the brand team", day: "9 Feb" },
    ],
  },
  {
    name: "Spring catalogue",
    icon: BookOpen,
    owner: "Hanna Lind",
    due: "Thursday, 26 February",
    budget: "€6,850 of €7,500",
    updates: [
      { note: "Sent to print, proofs arrive on Thursday", day: "Today" },
      { note: "Prices checked against the shop", day: "Monday" },
      { note: "Cover picture chosen", day: "6 Feb" },
    ],
  },
  {
    name: "Booking app",
    icon: CalendarDays,
    owner: "Mobile team",
    due: "Monday, 16 March",
    budget: "€31,000 of €52,000",
    updates: [
      { note: "Calendar sync works on Android, iPhone is next", day: "Yesterday" },
      { note: "Reminders go out a day before", day: "Monday" },
      { note: "First 40 people try the test version", day: "4 Feb" },
      { note: "Payments pass the bank's checks", day: "2 Feb" },
    ],
  },
  {
    name: "Office move",
    icon: Building2,
    owner: "Jonas Weber",
    due: "Sunday, 1 March",
    budget: "€9,400 of €12,000",
    updates: [
      { note: "New lease signed, keys on the first of March", day: "Monday" },
      { note: "Movers booked for the weekend", day: "5 Feb" },
    ],
  },
];

// #region demo
export function AppLayoutAside() {
  const current = signal(0);
  const project = () => PROJECTS[current()]!;

  return (
    <AppLayout id="app-layout-aside">
      <Navbar>
        <Sidebar.Trigger id="app-layout-aside-trigger" />
        <Navbar.Brand>
          <Icon icon={Waypoints} size={16} />
          <span>Tracker</span>
        </Navbar.Brand>
        <AppLayout.Title>{() => project().name}</AppLayout.Title>
        <Navbar.Spacer />
        <Aside.Trigger id="app-layout-aside-aside-trigger" />
      </Navbar>

      <Sidebar>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.GroupLabel>Projects</Sidebar.GroupLabel>
            <Sidebar.Menu>
              {PROJECTS.map((item, i) => (
                <Sidebar.MenuItem>
                  <Sidebar.MenuButton href={`#project-${i + 1}`} isCurrent={() => current() === i} onPress={() => current.set(i)}>
                    <Icon icon={item.icon} size={16} />
                    <span>{item.name}</span>
                  </Sidebar.MenuButton>
                </Sidebar.MenuItem>
              ))}
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
      </Sidebar>

      <AppLayout.Page>
        <div class="p-6">
          <h1 class="text-xl font-semibold">{project().name}</h1>
          <ul class="mt-3 divide-y divide-separator text-sm">
            <For each={project().updates} by={(update) => update.note}>
              {(update) => (
                <li class="flex gap-4 py-3.5">
                  <p class="min-w-0 flex-1">{update().note}</p>
                  <span class="shrink-0 text-muted">{update().day}</span>
                </li>
              )}
            </For>
          </ul>
        </div>
      </AppLayout.Page>

      <Aside aria-label="Project details">
        <div class="flex flex-col gap-4 text-sm">
          <h2 id="app-layout-aside-heading" class="font-semibold">
            {project().name}
          </h2>
          <div>
            <p class="text-muted">Owner</p>
            <p>{project().owner}</p>
          </div>
          <div>
            <p class="text-muted">Due</p>
            <p>{project().due}</p>
          </div>
          <div>
            <p class="text-muted">Spent</p>
            <p>{project().budget}</p>
          </div>
        </div>
      </Aside>
    </AppLayout>
  );
}
// #endregion

export default function Demo() {
  return <AppLayoutAside />;
}
