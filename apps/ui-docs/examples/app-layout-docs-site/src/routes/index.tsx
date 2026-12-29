import { Icon } from "@rivetjs/kit/icon";
import { BookOpen, Monitor, Moon, Sun } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { SearchField } from "@rivetjs/ui/search-field";
import { Segment } from "@rivetjs/ui/segment";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "AppLayout: Docs site" };

const NAV = [
  { title: "Getting started", pages: ["Introduction", "Installation", "Project structure"] },
  { title: "Guides", pages: ["Routing", "Data loading", "Forms", "Deployment"] },
  { title: "Reference", pages: ["CLI", "Configuration"] },
];

function DocsSidebar() {
  return (
    <Sidebar>
      <Sidebar.Content>
        {NAV.map((group) => (
          <Sidebar.Group>
            <Sidebar.GroupLabel>{group.title}</Sidebar.GroupLabel>
            <Sidebar.Menu>
              {group.pages.map((page) => (
                <Sidebar.MenuItem>
                  <Sidebar.MenuButton href="#" isCurrent={page === "Routing"}>
                    <span>{page}</span>
                  </Sidebar.MenuButton>
                </Sidebar.MenuItem>
              ))}
            </Sidebar.Menu>
          </Sidebar.Group>
        ))}
      </Sidebar.Content>
    </Sidebar>
  );
}

function ThemeSegment() {
  const themes = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "System", icon: Monitor },
  ];
  return (
    <Segment id="ads-theme" aria-label="Theme" size="sm" defaultSelectedKey="system">
      {themes.map((theme) => (
        <Segment.Item id={theme.id} aria-label={theme.label}>
          <Icon icon={theme.icon} size={16} />
        </Segment.Item>
      ))}
    </Segment>
  );
}

// #region demo
export function AppLayoutDocsSite() {
  return (
    <AppLayout id="app-layout-docs-site" collapsible="offcanvas">
      <Navbar>
        <Sidebar.Trigger id="ads-trigger" />
        <Navbar.Brand name="open">
          <Icon icon={BookOpen} size={16} />
          <span>Lattice docs</span>
        </Navbar.Brand>
        <SearchField name="q" aria-label="Search docs" class="max-w-xs min-w-0 flex-1">
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input id="ads-search" placeholder="Search" />
          </SearchField.Group>
        </SearchField>
        <Navbar.Spacer class="max-sm:hidden" />
        <ThemeSegment />
      </Navbar>
      <DocsSidebar />
      <AppLayout.Page class="max-w-2xl gap-3 p-6">
        <p class="text-sm text-muted">Guides</p>
        <h1 class="text-2xl font-semibold">Routing</h1>
        <p class="text-sm">
          Every file in the routes folder becomes a page. Folders nest, layouts wrap their children, and links between pages load only what changed.
        </p>
        <h2 class="mt-3 text-lg font-semibold">Names in brackets</h2>
        <p class="text-sm">A folder called [city] matches any one part of the address, and the page reads its value from the route parameters.</p>
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion

export default function Demo() {
  return <AppLayoutDocsSite />;
}
