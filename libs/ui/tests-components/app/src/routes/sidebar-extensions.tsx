// Everything a menu can do beside plain rows, on a resumed page. `#sx`: a tree (`#sx-tree`, arrow `#sx-arrow`, page `#sx-sub`), actions
// `#sx-actions`, a chip `#sx-chip`, lists with guide lines always, under the pointer and never (`#sx-lines-*`).
// `?part=pages` adds two menus in one place (`#sx-to-b` / `#sx-to-a`, shown one in `#sx-page`).
// `?part=top`: `#sx-top` in a frame has its links on top, too many for 800 px, one of them with pages.
// `?part=away`: `#sx-away` in a frame leaves nothing of its shut menu, moves nothing (`reduceMotion`) and follows an accessor
// (`#sx-away-log` notes what it was asked).
import { signal, type Signal } from "@rivetjs/reactivity";
import { useSearchParams } from "@rivetjs/router/client";
import { For } from "@rivetjs/runtime/dom";
import { Icon } from "@rivetjs/kit/icon";
import { Folder, House, Pencil, Trash2 } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar, useSidebarPages } from "@rivetjs/ui/sidebar";

export const head = { title: "Sidebar extensions" };

const FRAME = "mt-4 h-80 w-[800px] max-w-full";
const LINKS = ["Overview", "Projects", "Calendar", "Documents", "Reports", "Customers", "Invoices", "Suppliers", "Contracts", "Warehouses", "Settings"];

/** A row that shows the other menu. */
function PageButton(props: { id: string; to: string; label: string }) {
  const pages = useSidebarPages();
  const to = props.to;
  return (
    <Sidebar.MenuItem>
      <Sidebar.MenuButton id={props.id} onPress={() => pages.setActiveValue(to)}>
        <span>{props.label}</span>
      </Sidebar.MenuButton>
    </Sidebar.MenuItem>
  );
}

/** Two menus in one place. */
const TwoMenus = (props: { shown: Signal<string> }) => (
  <Sidebar.Pages value={props.shown}>
    <Sidebar.Page value="a" aria-label="Page A">
      <Sidebar.Menu>
        <PageButton id="sx-to-b" to="b" label="To B" />
      </Sidebar.Menu>
    </Sidebar.Page>
    <Sidebar.Page value="b" aria-label="Page B">
      <Sidebar.Menu>
        <PageButton id="sx-to-a" to="a" label="To A" />
      </Sidebar.Menu>
    </Sidebar.Page>
  </Sidebar.Pages>
);

/** A list with one open item, for the line that joins its pages. */
const Lines = (props: { id: string; shown?: boolean | "hover" }) => (
  <Sidebar.Menu id={props.id} showGuideLines={props.shown}>
    <Sidebar.MenuItem defaultExpanded>
      <Sidebar.MenuTrigger>
        <span>{props.id}</span>
      </Sidebar.MenuTrigger>
      <Sidebar.MenuSub>
        <Sidebar.MenuSubItem>
          <Sidebar.MenuSubButton href="#page">Page</Sidebar.MenuSubButton>
        </Sidebar.MenuSubItem>
      </Sidebar.MenuSub>
    </Sidebar.MenuItem>
  </Sidebar.Menu>
);

/** Links on top of the page, the ones without room in "More". */
const LinksOnTop = () => (
  <AppLayout id="sx-top" contained links="top" toggleShortcut={false} class={FRAME}>
    <Navbar>
      <Sidebar.Trigger id="sx-top-trigger" />
      <Navbar.Brand>Acme</Navbar.Brand>
    </Navbar>
    <Sidebar>
      <Sidebar.Content>
        <Sidebar.Menu>
          <Sidebar.MenuItem>
            <Sidebar.MenuTrigger id="sx-top-tree">
              <span>Teams</span>
              <Sidebar.MenuIndicator />
            </Sidebar.MenuTrigger>
            <Sidebar.MenuSub>
              <Sidebar.MenuSubItem>
                <Sidebar.MenuSubButton id="sx-top-sub" href="#design">
                  Design
                </Sidebar.MenuSubButton>
              </Sidebar.MenuSubItem>
            </Sidebar.MenuSub>
          </Sidebar.MenuItem>
          <For each={LINKS} by={(name) => name}>
            {(name) => (
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href={`#${name}`}>
                  <span>{name}</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            )}
          </For>
        </Sidebar.Menu>
      </Sidebar.Content>
    </Sidebar>
    <AppLayout.Page id="sx-top-page">x</AppLayout.Page>
  </AppLayout>
);

/** A menu of which nothing is left when it is shut, opened by the app alone. */
function MenuAway() {
  const isOpen = signal(false);
  const asked = signal("");
  return (
    <AppLayout
      id="sx-away"
      contained
      collapsible="offcanvas"
      reduceMotion
      toggleShortcut={false}
      open={() => isOpen()}
      onOpenChange={(next) => asked.set(asked() + (next ? "o" : "c"))}
      class={FRAME}
    >
      <Navbar>
        <Sidebar.Trigger id="sx-away-trigger" />
      </Navbar>
      <Sidebar id="sx-away-menu">
        <Sidebar.Content>
          <Sidebar.Menu>
            <Sidebar.MenuItem>
              <Sidebar.MenuButton id="sx-away-row" href="#away">
                Away
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
          </Sidebar.Menu>
        </Sidebar.Content>
      </Sidebar>
      <AppLayout.Page id="sx-away-page">
        <button id="sx-away-open" onClick={() => isOpen.set(true)}>
          Open
        </button>
        <output id="sx-away-log">{asked()}</output>
      </AppLayout.Page>
    </AppLayout>
  );
}

export default function SidebarExtensionsStories() {
  const page = signal("a");
  const part = useSearchParams()().get("part");
  if (part === "top") return <LinksOnTop />;
  if (part === "away") return <MenuAway />;
  return (
    <AppLayout id="sx">
      <Sidebar>
        <Sidebar.Content>
          <Sidebar.Menu>
            <Sidebar.MenuItem>
              <Sidebar.MenuButton id="sx-home" href="#home" isCurrent>
                <Icon icon={House} />
                <span>Home</span>
                <Sidebar.MenuChip id="sx-chip">5</Sidebar.MenuChip>
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
            <Sidebar.MenuItem defaultExpanded>
              <Sidebar.MenuTrigger id="sx-tree">
                <Icon icon={Folder} />
                <span>Projects</span>
                <Sidebar.MenuIndicator id="sx-arrow" />
              </Sidebar.MenuTrigger>
              <Sidebar.MenuSub>
                <Sidebar.MenuSubItem>
                  <Sidebar.MenuSubButton id="sx-sub" href="#atlas">
                    Atlas
                  </Sidebar.MenuSubButton>
                  <Sidebar.MenuActions id="sx-actions" aria-label="Project actions">
                    <Sidebar.MenuAction aria-label="Rename">
                      <Icon icon={Pencil} size={14} />
                    </Sidebar.MenuAction>
                    <Sidebar.MenuAction aria-label="Delete">
                      <Icon icon={Trash2} size={14} />
                    </Sidebar.MenuAction>
                  </Sidebar.MenuActions>
                </Sidebar.MenuSubItem>
              </Sidebar.MenuSub>
            </Sidebar.MenuItem>
          </Sidebar.Menu>
          {part === "pages" ? <TwoMenus shown={page} /> : null}
          <Lines id="sx-lines-always" />
          <Lines id="sx-lines-hover" shown="hover" />
          <Lines id="sx-lines-never" shown={false} />
        </Sidebar.Content>
      </Sidebar>
      <AppLayout.Page class="p-4">
        <p id="sx-page">{page()}</p>
      </AppLayout.Page>
    </AppLayout>
  );
}
