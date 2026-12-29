import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";
import { Anchor, BookOpen, ChartLine } from "lucide";

export const head = { title: "Sidebar: One open at a time" };

const SECTIONS = [
  { id: "guides", title: "Guides", icon: BookOpen, pages: ["First steps", "Roles", "Imports"] },
  { id: "reports", title: "Reports", icon: ChartLine, pages: ["This week", "By team"] },
];

// #region demo
export function LibrarySidebar() {
  const open = signal<string | null>("guides");
  return (
    <Sidebar>
      <Sidebar.Content>
        <Sidebar.Group>
          <Sidebar.Menu>
            {SECTIONS.map((section) => (
              <Sidebar.MenuItem
                id={`soo-${section.id}`}
                isExpanded={() => open() === section.id}
                onExpandedChange={(isExpanded) => open.set(isExpanded ? section.id : null)}
              >
                <Sidebar.MenuTrigger>
                  <Icon icon={section.icon} size={16} />
                  <span>{section.title}</span>
                  <Sidebar.MenuIndicator />
                </Sidebar.MenuTrigger>
                <Sidebar.MenuSub>
                  {section.pages.map((page) => (
                    <Sidebar.MenuSubItem>
                      <Sidebar.MenuSubButton href="#">
                        <span>{page}</span>
                      </Sidebar.MenuSubButton>
                    </Sidebar.MenuSubItem>
                  ))}
                </Sidebar.MenuSub>
              </Sidebar.MenuItem>
            ))}
          </Sidebar.Menu>
        </Sidebar.Group>
      </Sidebar.Content>
    </Sidebar>
  );
}
// #endregion

export default function Demo() {
  return (
    <AppLayout>
      <Navbar>
        <Sidebar.Trigger />
        <Navbar.Brand href="#">
          <Icon icon={Anchor} size={16} />
          <span>Harbour</span>
        </Navbar.Brand>
        <AppLayout.Title>Library</AppLayout.Title>
      </Navbar>
      <LibrarySidebar />
      <AppLayout.Page class="p-6">
        <h1 class="text-xl font-semibold">Library</h1>
      </AppLayout.Page>
    </AppLayout>
  );
}
