import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Archive, Calendar, Folder, FolderKanban, Hexagon, House, Inbox, Pencil, Plus, Search, Settings, Trash2 } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "Sidebar: complex app shell" };

const projects = [
  { id: "launch", title: "Launch", pages: ["Roadmap", "Budget", "Press kit"] },
  { id: "research", title: "Research", pages: ["Interviews", "Survey"] },
];

// #region demo
export default function SidebarAppShell() {
  const current = signal("Overview");
  return (
    <AppLayout>
      <Navbar>
        <Sidebar.Trigger id="sas-trigger" />
        <Navbar.Brand href="#">
          <Icon icon={Hexagon} size={16} />
          <span>Northwind Studio</span>
        </Navbar.Brand>
        <AppLayout.Title>{current()}</AppLayout.Title>
      </Navbar>
      <Sidebar>
        <Sidebar.Header>
          <Sidebar.Menu>
            <Sidebar.MenuItem>
              <Sidebar.MenuButton href="#search">
                <Icon icon={Search} size={16} />
                <span>Search</span>
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
          </Sidebar.Menu>
        </Sidebar.Header>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.GroupLabel>Workspace</Sidebar.GroupLabel>
            <Sidebar.Menu>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href="#overview" isCurrent={() => current() === "Overview"} onPress={() => current.set("Overview")}>
                  <Icon icon={House} size={16} />
                  <span>Overview</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href="#inbox" isCurrent={() => current() === "Inbox"} onPress={() => current.set("Inbox")}>
                  <Icon icon={Inbox} size={16} />
                  <span>Inbox</span>
                </Sidebar.MenuButton>
                <Sidebar.MenuBadge id="sas-inbox-count">12</Sidebar.MenuBadge>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href="#calendar" isCurrent={() => current() === "Calendar"} onPress={() => current.set("Calendar")}>
                  <Icon icon={Calendar} size={16} />
                  <span>Calendar</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            </Sidebar.Menu>
          </Sidebar.Group>
          <Sidebar.Group>
            <Sidebar.GroupLabel>Projects</Sidebar.GroupLabel>
            <Sidebar.GroupAction aria-label="New project">
              <Icon icon={Plus} size={16} />
            </Sidebar.GroupAction>
            <Sidebar.Menu>
              <Sidebar.MenuItem defaultExpanded>
                <Sidebar.MenuTrigger id="sas-projects-trigger">
                  <Icon icon={FolderKanban} size={16} />
                  <span>Active projects</span>
                  <Sidebar.MenuIndicator />
                </Sidebar.MenuTrigger>
                <Sidebar.MenuSub>
                  {projects.map((project) => (
                    <Sidebar.MenuSubItem defaultExpanded={project.id === "launch"}>
                      <Sidebar.MenuTrigger>
                        <Icon icon={Folder} size={16} />
                        <span>{project.title}</span>
                        <Sidebar.MenuIndicator />
                      </Sidebar.MenuTrigger>
                      <Sidebar.MenuSub>
                        {project.pages.map((page) => (
                          <Sidebar.MenuSubItem>
                            <Sidebar.MenuSubButton
                              id={"sas-" + page.toLowerCase().replace(" ", "-")}
                              href={"#" + page.toLowerCase().replace(" ", "-")}
                              isCurrent={() => current() === page}
                              onPress={() => current.set(page)}
                            >
                              <span>{page}</span>
                            </Sidebar.MenuSubButton>
                          </Sidebar.MenuSubItem>
                        ))}
                      </Sidebar.MenuSub>
                    </Sidebar.MenuSubItem>
                  ))}
                </Sidebar.MenuSub>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href="#archive" isCurrent={() => current() === "Archive"} onPress={() => current.set("Archive")}>
                  <Icon icon={Archive} size={16} />
                  <span>Archive</span>
                </Sidebar.MenuButton>
                <Sidebar.MenuActions aria-label="Archive actions">
                  <Sidebar.MenuAction showOnHover aria-label="Rename archive">
                    <Icon icon={Pencil} size={14} />
                  </Sidebar.MenuAction>
                  <Sidebar.MenuAction showOnHover aria-label="Empty archive">
                    <Icon icon={Trash2} size={14} />
                  </Sidebar.MenuAction>
                </Sidebar.MenuActions>
              </Sidebar.MenuItem>
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
        <Sidebar.Footer>
          <Sidebar.Menu>
            <Sidebar.MenuItem>
              <Sidebar.MenuButton href="#settings" isCurrent={() => current() === "Settings"} onPress={() => current.set("Settings")}>
                <Icon icon={Settings} size={16} />
                <span>Settings</span>
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
          </Sidebar.Menu>
        </Sidebar.Footer>
      </Sidebar>
      <AppLayout.Page class="p-6">
        <h1 id="sas-title" class="text-xl font-semibold">
          {current()}
        </h1>
        <p class="mt-2 text-sm text-muted">Expand a project, open a page, hover Archive for its actions.</p>
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion
