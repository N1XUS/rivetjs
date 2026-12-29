import { Icon } from "@rivetjs/kit/icon";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Aside } from "@rivetjs/ui/aside";
import { Navbar } from "@rivetjs/ui/navbar";
import { Tabs } from "@rivetjs/ui/tabs";
import { Waypoints } from "lucide";

export const head = { title: "Aside: Your own content" };

const HISTORY = [
  { what: "Moved to review", when: "Today, 10:20" },
  { what: "Two files added", when: "Yesterday" },
  { what: "Created by Ana", when: "Monday" },
];

// #region demo
export function TaskAside() {
  return (
    <Aside id="asp" aria-label="Task">
      <Tabs defaultSelectedKey="task">
        <Tabs.ListContainer>
          <Tabs.List aria-label="Task">
            <Tabs.Tab id="task">Task</Tabs.Tab>
            <Tabs.Tab id="history">History</Tabs.Tab>
          </Tabs.List>
        </Tabs.ListContainer>
        <Tabs.Panel id="task" class="px-1 pt-3 text-sm">
          <h2 class="text-base font-semibold">Launch page</h2>
          <p class="mt-1 text-muted">Words and pictures for the first of March.</p>
        </Tabs.Panel>
        <Tabs.Panel id="history" class="px-1 pt-3 text-sm">
          <ul class="flex flex-col gap-4">
            {HISTORY.map((entry) => (
              <li>
                {entry.what}
                <span class="block text-muted">{entry.when}</span>
              </li>
            ))}
          </ul>
        </Tabs.Panel>
      </Tabs>
    </Aside>
  );
}
// #endregion

export default function Demo() {
  return (
    <AppLayout>
      <Navbar>
        <Navbar.Brand href="#">
          <Icon icon={Waypoints} size={16} />
          <span>Tracker</span>
        </Navbar.Brand>
        <AppLayout.Title>Launch page</AppLayout.Title>
        <Navbar.Spacer />
        <Aside.Trigger />
      </Navbar>
      <AppLayout.Page class="p-6">
        <h1 class="text-xl font-semibold">Launch page</h1>
      </AppLayout.Page>
      <TaskAside />
    </AppLayout>
  );
}
