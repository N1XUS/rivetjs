// DOM-target suite of `Sidebar` on happy-dom, inside an `AppLayout`: rows as links and buttons, the row of the page one is on, what
// stands at the end of a row, a tree by `MenuTrigger` and by `MenuExpand` (signal both ways, accessor, disabled), guide lines, the stack
// of pages, the group at the end, "More" for links on top. Icons, names beside them, the phone panel and the marks need a real layout:
// `tests-components/sidebar*.test.ts`.
import { afterEach, beforeEach, test } from "vitest";
import assert from "node:assert/strict";
import type { Content } from "@rivetjs/runtime/jsx-runtime";
import type { SidebarMenuItemProps } from "../src/components/sidebar/index.ts";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();

const { cleanup, render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { AppLayout } = await import("../src/components/app-layout/index.ts");
const parts = await import("../src/components/sidebar/index.ts");
const { Sidebar, useSidebarPages } = parts;

/** happy-dom lays nothing out: every element says it is as wide as a window. */
Object.defineProperty(window.HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 1280 });

const flush = () => new Promise((r) => setTimeout(r, 20));
const q = (sel: string) => document.querySelector(sel) as HTMLElement | null;
const press = async (sel: string) => {
  q(sel)!.click();
  await flush();
};

/** A menu with these rows. */
const Rows = (props: { children?: Content }) => (
  <AppLayout>
    <Sidebar>
      <Sidebar.Content>
        <Sidebar.Menu>{props.children}</Sidebar.Menu>
      </Sidebar.Content>
    </Sidebar>
  </AppLayout>
);

/** A test that failed half way leaves its layout, and that one would hear the keys of the next test. */
afterEach(() => cleanup());
beforeEach(() => {
  document.body.innerHTML = "";
});

test("sidebar: every region is in the menu, in the order it was written, with the class of the app", () => {
  const r = render(() => (
    <AppLayout>
      <Sidebar id="menu" class="own-menu">
        <Sidebar.Header class="own-header">
          <Sidebar.Input placeholder="Search" aria-label="Search" />
        </Sidebar.Header>
        <Sidebar.Separator />
        <Sidebar.Content class="own-content">
          <Sidebar.Group>
            <Sidebar.GroupLabel>Projects</Sidebar.GroupLabel>
            <Sidebar.GroupAction aria-label="Add project">+</Sidebar.GroupAction>
            <Sidebar.GroupContent>
              <Sidebar.Menu>
                <Sidebar.MenuItem>
                  <Sidebar.MenuSkeleton showIcon width="40%" />
                </Sidebar.MenuItem>
              </Sidebar.Menu>
            </Sidebar.GroupContent>
          </Sidebar.Group>
        </Sidebar.Content>
        <Sidebar.Footer class="own-footer">Ada</Sidebar.Footer>
      </Sidebar>
    </AppLayout>
  ));
  const menu = q("#menu")!;
  assert.ok(menu.classList.contains("own-menu"));
  const regions = [".own-header", "hr", ".own-content", ".own-footer"].map((sel) => menu.querySelector(sel)!);
  assert.ok(regions.every(Boolean));
  for (const [i, region] of regions.slice(1).entries())
    assert.ok(regions[i]!.compareDocumentPosition(region) & window.Node.DOCUMENT_POSITION_FOLLOWING, `region ${i + 1} follows`);
  assert.equal(menu.querySelector("nav"), regions[2]);
  assert.equal(menu.querySelector("input")!.placeholder, "Search");
  const group = menu.querySelector("[role=group]")!;
  assert.match(group.textContent!, /Projects/);
  assert.equal(group.querySelector("button")!.getAttribute("aria-label"), "Add project");
  const bone = menu.querySelector("[data-slot=sidebar-menu-skeleton]")!;
  assert.equal(bone.getAttribute("aria-hidden"), "true");
  assert.equal(bone.children.length, 2, "a place for the icon and one for the words");
  assert.equal((bone.children[1] as HTMLElement).style.width, "40%");
  r.unmount();
});

test("sidebar: a row with an address is a link, one without a button, and a press reaches the app", async () => {
  let pressed = 0;
  const r = render(() => (
    <Rows>
      <Sidebar.MenuItem>
        <Sidebar.MenuButton id="link" href="/home">
          Home
        </Sidebar.MenuButton>
      </Sidebar.MenuItem>
      <Sidebar.MenuItem>
        <Sidebar.MenuButton id="button" size="lg" variant="outline" onPress={() => pressed++}>
          Sync
        </Sidebar.MenuButton>
      </Sidebar.MenuItem>
      <Sidebar.MenuItem>
        <Sidebar.MenuButton id="outside" href="https://example.com">
          Help
        </Sidebar.MenuButton>
      </Sidebar.MenuItem>
      <Sidebar.MenuItem>
        <Sidebar.MenuButton id="reload" href="/old" forceReload>
          Old
        </Sidebar.MenuButton>
      </Sidebar.MenuItem>
    </Rows>
  ));
  assert.equal(q("#link")!.tagName, "A");
  assert.equal(q("#link")!.getAttribute("href"), "/home");
  assert.equal(q("#link")!.getAttribute("data-size"), "default");
  assert.equal(q("#button")!.tagName, "BUTTON");
  assert.deepEqual([q("#button")!.getAttribute("data-size"), q("#button")!.getAttribute("data-variant")], ["lg", "outline"]);
  assert.deepEqual([q("#outside")!.getAttribute("target"), q("#outside")!.getAttribute("rel")], ["_blank", "noopener noreferrer"]);
  assert.ok(q("#reload")!.hasAttribute("data-rivet-reload"));
  await press("#button");
  assert.equal(pressed, 1);
  r.unmount();
});

test("sidebar: the page one is on is said aloud and is live; isActive only marks the row", async () => {
  const page = signal("home");
  const r = render(() => (
    <Rows>
      <Sidebar.MenuItem>
        <Sidebar.MenuButton id="home" href="/home" isCurrent={() => page() === "home"}>
          Home
        </Sidebar.MenuButton>
      </Sidebar.MenuItem>
      <Sidebar.MenuItem>
        <Sidebar.MenuButton id="inbox" href="/inbox" isCurrent={page() === "inbox"}>
          Inbox
        </Sidebar.MenuButton>
      </Sidebar.MenuItem>
      <Sidebar.MenuItem>
        <Sidebar.MenuButton id="tools" isActive>
          Tools
        </Sidebar.MenuButton>
      </Sidebar.MenuItem>
    </Rows>
  ));
  const current = () => [...document.querySelectorAll("[aria-current=page]")].map((row) => row.id);
  assert.deepEqual(current(), ["home"]);
  assert.ok(q("#tools")!.hasAttribute("data-active"));
  page.set("inbox");
  await flush();
  assert.deepEqual(current(), ["inbox"]);
  r.unmount();
});

test("sidebar: badge and actions stand beside the row, never in the link", () => {
  const r = render(() => (
    <Rows>
      <Sidebar.MenuItem id="item">
        <Sidebar.MenuButton id="row" href="/inbox">
          <span>Inbox</span>
          <Sidebar.MenuChip id="chip" color="success">
            New
          </Sidebar.MenuChip>
        </Sidebar.MenuButton>
        <Sidebar.MenuBadge id="badge" color="danger">
          24
        </Sidebar.MenuBadge>
        <Sidebar.MenuActions id="actions" aria-label="Inbox actions">
          <Sidebar.MenuAction aria-label="Edit">e</Sidebar.MenuAction>
          <Sidebar.MenuAction aria-label="Delete" showOnHover>
            d
          </Sidebar.MenuAction>
        </Sidebar.MenuActions>
      </Sidebar.MenuItem>
    </Rows>
  ));
  const row = q("#row")!;
  assert.equal(row.querySelector("button, [data-slot=sidebar-menu-badge]"), null);
  assert.equal(q("#badge")!.textContent, "24");
  assert.equal(q("#badge")!.getAttribute("data-color"), "danger");
  assert.match(q("#chip")!.className, /chip--success/);
  assert.equal(q("#actions")!.getAttribute("role"), "group");
  assert.deepEqual(
    [...q("#actions")!.querySelectorAll("button")].map((button) => [button.getAttribute("aria-label"), button.hasAttribute("data-on-hover")]),
    [
      ["Edit", false],
      ["Delete", true],
    ],
  );
  r.unmount();
});

/** An item with one page below it. */
const Tree = (props: SidebarMenuItemProps) => (
  <Sidebar.MenuItem id="tree" {...props}>
    <Sidebar.MenuTrigger id="tree-row">
      <span>Projects</span>
      <Sidebar.MenuIndicator id="arrow" />
    </Sidebar.MenuTrigger>
    <Sidebar.MenuSub>
      <Sidebar.MenuSubItem>
        <Sidebar.MenuSubButton id="page" href="/atlas" isCurrent>
          Atlas
        </Sidebar.MenuSubButton>
      </Sidebar.MenuSubItem>
    </Sidebar.MenuSub>
  </Sidebar.MenuItem>
);
const treeState = () => [q("#tree")!.hasAttribute("data-open"), q("#tree-row")!.getAttribute("aria-expanded")];

test("sidebar tree: a row folds and unfolds its pages", async () => {
  const calls: boolean[] = [];
  const r = render(() => (
    <Rows>
      <Tree defaultExpanded onExpandedChange={(isExpanded) => calls.push(isExpanded)} />
    </Rows>
  ));
  assert.deepEqual(treeState(), [true, "true"], "open at first");
  assert.ok(q("#arrow")!.querySelector("svg"), "our arrow");
  assert.equal(q("#arrow")!.getAttribute("aria-hidden"), "true");
  assert.equal(q("#page")!.getAttribute("aria-current"), "page");
  await press("#tree-row");
  assert.deepEqual(treeState(), [false, "false"], "folded");
  await press("#tree-row");
  assert.deepEqual(treeState(), [true, "true"], "unfolded");
  assert.deepEqual(calls, [false, true]);
  r.unmount();
});

test("sidebar tree: shut at first, follows a signal both ways, and an accessor only when the app says so", async () => {
  const isExpanded = signal(false);
  const r = render(() => (
    <Rows>
      <Tree isExpanded={isExpanded} />
    </Rows>
  ));
  assert.deepEqual(treeState(), [false, "false"]);
  isExpanded.set(true);
  await flush();
  assert.deepEqual(treeState(), [true, "true"]);
  await press("#tree-row");
  assert.equal(isExpanded(), false);
  r.unmount();
  const asked: boolean[] = [];
  const o = render(() => (
    <Rows>
      <Tree isExpanded={() => isExpanded()} onExpandedChange={(next) => asked.push(next)} />
    </Rows>
  ));
  await press("#tree-row");
  assert.deepEqual(asked, [true]);
  assert.deepEqual(treeState(), [false, "false"]);
  o.unmount();
});

test("sidebar tree: a disabled item keeps its pages as they are", async () => {
  const r = render(() => (
    <Rows>
      <Tree defaultExpanded isDisabled />
    </Rows>
  ));
  assert.equal((q("#tree-row") as HTMLButtonElement).disabled, true);
  await press("#tree-row");
  assert.deepEqual(treeState(), [true, "true"]);
  r.unmount();
});

test("sidebar tree: with MenuExpand the row leads to its page and the arrow unfolds the others", async () => {
  const r = render(() => (
    <Rows>
      <Sidebar.MenuItem id="team" expandable>
        <Sidebar.MenuButton id="team-row" href="#team">
          Team
        </Sidebar.MenuButton>
        <Sidebar.MenuExpand id="team-arrow" />
        <Sidebar.MenuSub>
          <Sidebar.MenuSubItem>
            <Sidebar.MenuSubButton href="#ada">Ada</Sidebar.MenuSubButton>
          </Sidebar.MenuSubItem>
        </Sidebar.MenuSub>
      </Sidebar.MenuItem>
    </Rows>
  ));
  const state = () => [q("#team")!.hasAttribute("data-open"), q("#team-arrow")!.getAttribute("aria-expanded")];
  assert.equal(q("#team-arrow")!.tagName, "BUTTON");
  assert.equal(q("#team-arrow")!.getAttribute("aria-label"), "Show pages");
  assert.deepEqual(state(), [false, "false"]);
  await press("#team-row");
  assert.deepEqual(state(), [false, "false"], "the row is a link and nothing else");
  await press("#team-arrow");
  assert.deepEqual(state(), [true, "true"]);
  r.unmount();
});

test("sidebar tree: pages that nobody may fold are there from the start", () => {
  const r = render(() => (
    <Rows>
      <Sidebar.MenuItem id="fixed">
        <Sidebar.MenuButton href="#a">A</Sidebar.MenuButton>
        <Sidebar.MenuSub>
          <Sidebar.MenuSubItem>
            <Sidebar.MenuSubButton href="#b">B</Sidebar.MenuSubButton>
          </Sidebar.MenuSubItem>
        </Sidebar.MenuSub>
      </Sidebar.MenuItem>
    </Rows>
  ));
  assert.ok(q("#fixed")!.hasAttribute("data-open"));
  r.unmount();
});

test("sidebar: guide lines always, under the pointer, or never", () => {
  const linesOf = (shown?: boolean | "hover") => {
    const r = render(() => (
      <AppLayout>
        <Sidebar.Menu id="lines" showGuideLines={shown}>
          <Sidebar.MenuItem />
        </Sidebar.Menu>
      </AppLayout>
    ));
    const value = q("#lines")!.getAttribute("data-guide-lines");
    r.unmount();
    return value;
  };
  assert.deepEqual([linesOf(), linesOf(true), linesOf("hover"), linesOf(false)], [null, null, "hover", "none"]);
});

test("sidebar: a group is pushed to the end only when asked", () => {
  const r = render(() => (
    <AppLayout>
      <Sidebar.Group id="top" />
      <Sidebar.Group id="end" atEnd />
    </AppLayout>
  ));
  assert.deepEqual([q("#top")!.hasAttribute("data-at-end"), q("#end")!.hasAttribute("data-at-end")], [false, true]);
  r.unmount();
});

/** A row that goes to another menu of the stack. */
const Go = (props: { to: string }) => {
  const pages = useSidebarPages();
  const to = props.to;
  return (
    <button id={`to-${to}`} onClick={() => pages.setActiveValue(to)}>
      {to}
    </button>
  );
};

test("sidebar pages: one menu of the stack is seen, a row goes to another one", async () => {
  const page = signal("main");
  const r = render(() => (
    <AppLayout>
      <Sidebar>
        <Sidebar.Content>
          <Sidebar.Pages value={page}>
            <Sidebar.Page value="main">
              <Go to="settings" />
            </Sidebar.Page>
            <Sidebar.Page value="settings">
              <Go to="main" />
            </Sidebar.Page>
          </Sidebar.Pages>
        </Sidebar.Content>
      </Sidebar>
    </AppLayout>
  ));
  const shown = () =>
    [...document.querySelectorAll<HTMLElement>("[data-slot=sidebar-page]")].filter((menu) => !menu.hasAttribute("hidden")).map((menu) => menu.dataset.value);
  assert.deepEqual(shown(), ["main"]);
  await press("#to-settings");
  assert.equal(page(), "settings");
  page.set("main");
  await flush();
  assert.equal(q('[data-slot=sidebar-page][data-value="main"]')!.hasAttribute("hidden"), false);
  r.unmount();
});

test("sidebar: links on top have a last item for those without room, a menu at the side has none", async () => {
  const links = signal<"side" | "top">("side");
  const r = render(() => (
    <AppLayout links={links()} labels={{ more: "Ще" }}>
      <Sidebar>
        <Sidebar.Content>
          <Sidebar.Menu>
            <Sidebar.MenuItem>
              <Sidebar.MenuButton href="/a">A</Sidebar.MenuButton>
            </Sidebar.MenuItem>
          </Sidebar.Menu>
        </Sidebar.Content>
      </Sidebar>
    </AppLayout>
  ));
  assert.equal(q("[data-shell-more]"), null);
  links.set("top");
  await flush();
  assert.equal(q("[data-shell-more] button")!.textContent, "Ще");
  r.unmount();
});

test("sidebar: a part in the wrong place says which one", () => {
  assert.throws(() => render(() => <Sidebar>x</Sidebar>), /Sidebar outside AppLayout/);
  assert.throws(
    () =>
      render(() => (
        <AppLayout>
          <Sidebar.MenuTrigger>x</Sidebar.MenuTrigger>
        </AppLayout>
      )),
    /Sidebar\.MenuTrigger outside Sidebar\.MenuItem/,
  );
});

test("sidebar: parts by name and by dot are the same", () => {
  assert.equal(Sidebar.Root, Sidebar);
  assert.equal(parts.SidebarRoot, Sidebar);
  assert.equal(Sidebar.MenuButton, parts.SidebarMenuButton);
  assert.equal(Sidebar.MenuExpand, parts.SidebarMenuExpand);
  assert.equal(Sidebar.MenuSubItem, Sidebar.MenuItem);
});
