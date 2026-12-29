// DOM-target suite of `AppLayout` and `Aside` on happy-dom: landmarks and what is left out, looks as live attributes, open state of
// both panels (trigger, signal both ways, accessor, cookie, shortcut, `useAppLayout`), the life of a panel over the page of a phone or
// a tablet apart from the one beside it, ARIA of the edges, widths, words, router. What needs a real layout (places, dragging, focus,
// scroll lock) is in `tests-components/app-layout.test.ts` and `sidebar-resize.test.ts`.
import { afterEach, beforeEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();

const { cleanup, render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const ui = await import("../src/components/app-layout/index.ts");
const { Aside } = await import("../src/components/aside/index.ts");
const { Navbar } = await import("../src/components/navbar/index.ts");
const { Sidebar } = await import("../src/components/sidebar/index.ts");
const { AppLayout, rememberedLayout, useAppLayout } = ui;

type Controls = ReturnType<typeof useAppLayout>;

const WINDOW = 1280;
const TABLET = 900;
const PHONE = 390;

/** happy-dom lays nothing out: every element says it is this wide, which is what the layout asks its root. */
let layoutWidth = WINDOW;
Object.defineProperty(window.HTMLElement.prototype, "clientWidth", { configurable: true, get: () => layoutWidth });
/** A person who wants no motion: happy-dom reports every cancelled animation as an error, browsers do not. */
globalThis.matchMedia = ((query: string) => ({ matches: /reduce/.test(query), addEventListener() {}, removeEventListener() {} })) as never;

const flush = () => new Promise((r) => setTimeout(r, 20));
const q = (sel: string) => document.querySelector(sel) as HTMLElement | null;
const root = () => q("[data-slot=app-layout]")!;
const trigger = (panel: "menu" | "aside") => q(`[data-shell-trigger=${panel}]`)!;
const key = (target: EventTarget, init: KeyboardEventInit) =>
  target.dispatchEvent(
    new (window as unknown as { KeyboardEvent: typeof KeyboardEvent }).KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init }),
  );
const forgetCookies = () => {
  for (const name of ["sidebar_state", "aside_state", "sidebar_width", "aside_width"]) document.cookie = `${name}=; path=/; max-age=0`;
};
/** Moves a pointer over the layout, which is when it measures itself. */
const touch = async () => {
  root().dispatchEvent(new (window as unknown as { PointerEvent: typeof PointerEvent }).PointerEvent("pointerover", { bubbles: true }));
  await flush();
};

/** Hands the controls of the layout around it to the test. */
const Probe = (props: { onReady: (controls: Controls) => void }) => {
  props.onReady(useAppLayout());
  return null;
};

const Menu = () => (
  <Sidebar>
    <Sidebar.Content>
      <Sidebar.Menu>
        <Sidebar.MenuItem>
          <Sidebar.MenuButton id="home" href="/home">
            Home
          </Sidebar.MenuButton>
        </Sidebar.MenuItem>
      </Sidebar.Menu>
    </Sidebar.Content>
  </Sidebar>
);

const Bar = () => (
  <Navbar>
    <Sidebar.Trigger />
    <AppLayout.Title>Orders</AppLayout.Title>
    <Navbar.Spacer />
    <Aside.Trigger />
  </Navbar>
);

/** A test that failed half way leaves its layout, and that one would hear the keys of the next test. */
afterEach(() => cleanup());
beforeEach(() => {
  document.body.innerHTML = "";
  layoutWidth = WINDOW;
  forgetCookies();
});

test("app-layout: every part is a landmark with a name, and stands inside the layout", () => {
  const r = render(() => (
    <AppLayout id="L" class="own">
      <Bar />
      <Menu />
      <AppLayout.Page>
        <AppLayout.Toolbar>Tools</AppLayout.Toolbar>
        <p id="text">Page</p>
        <AppLayout.Status>Saved</AppLayout.Status>
      </AppLayout.Page>
      <Aside>Facts</Aside>
    </AppLayout>
  ));
  assert.equal(root().id, "L");
  assert.ok(root().classList.contains("own"));
  assert.equal(root().querySelectorAll("header, nav, main, aside").length, 4);
  assert.equal(q("nav")!.getAttribute("aria-label"), "Main");
  assert.equal(q("aside")!.getAttribute("aria-label"), "Details");
  assert.equal(q("#text")!.closest("main"), q("[data-slot=app-layout-page]"));
  assert.deepEqual(
    [...q("main")!.children].map((child) => child.textContent),
    ["Tools", "Page", "Saved"],
  );
  assert.equal(trigger("menu").getAttribute("aria-label"), "Menu");
  assert.equal(trigger("aside").getAttribute("aria-label"), "Details panel");
  r.unmount();
});

test("app-layout: a part that is not written leaves nothing behind", () => {
  const r = render(() => (
    <AppLayout>
      <AppLayout.Page>x</AppLayout.Page>
    </AppLayout>
  ));
  assert.equal(root().querySelector("header, nav, aside, [data-slot=sidebar], [role=separator]"), null);
  assert.equal(q("main")!.textContent, "x");
  r.unmount();
});

test("app-layout: look, side, size and place of the links are live", async () => {
  const isOther = signal(false);
  const looks = ["variant", "links", "collapsible", "side", "size"] as const;
  const seen = () => looks.map((name) => root().getAttribute(`data-${name}`));
  const r = render(() => (
    <AppLayout
      variant={isOther() ? "cards" : undefined}
      links={isOther() ? "top" : undefined}
      collapsible={isOther() ? "offcanvas" : undefined}
      side={isOther() ? "right" : undefined}
      size={isOther() ? "sm" : undefined}
    >
      <Menu />
    </AppLayout>
  ));
  assert.deepEqual(seen(), ["plain", "side", "icon", "left", "md"]);
  isOther.set(true);
  await flush();
  assert.deepEqual(seen(), ["cards", "top", "offcanvas", "right", "sm"]);
  r.unmount();
});

test("app-layout: says what scrolls; contained wins over scrollMode", () => {
  const scrollOf = (props: { contained?: boolean; scrollMode?: "page" | "content" }) => {
    const r = render(() => (
      <AppLayout contained={props.contained} scrollMode={props.scrollMode}>
        x
      </AppLayout>
    ));
    const value = root().getAttribute("data-scroll");
    assert.equal(root().hasAttribute("contained"), false);
    r.unmount();
    return value;
  };
  assert.equal(scrollOf({}), "page");
  assert.equal(scrollOf({ scrollMode: "content" }), "content");
  assert.equal(scrollOf({ contained: true, scrollMode: "page" }), "contained");
});

test("app-layout: the menu follows a signal and writes to it", async () => {
  const open = signal(true);
  const calls: boolean[] = [];
  const r = render(() => (
    <AppLayout open={open} onOpenChange={(isOpen) => calls.push(isOpen)}>
      <Bar />
      <Menu />
    </AppLayout>
  ));
  assert.ok(root().hasAttribute("data-open"));
  open.set(false);
  await flush();
  assert.equal(root().hasAttribute("data-open"), false);
  trigger("menu").click();
  await flush();
  assert.equal(open(), true);
  assert.ok(root().hasAttribute("data-open"));
  assert.deepEqual(calls, [true]);
  r.unmount();
});

test("app-layout: with an accessor the app decides, a press only asks", async () => {
  const isOpen = signal(false);
  const asked: boolean[] = [];
  const r = render(() => (
    <AppLayout open={() => isOpen()} onOpenChange={(next) => asked.push(next)}>
      <Bar />
      <Menu />
    </AppLayout>
  ));
  trigger("menu").click();
  await flush();
  assert.deepEqual(asked, [true]);
  assert.equal(root().hasAttribute("data-open"), false);
  isOpen.set(true);
  await flush();
  assert.ok(root().hasAttribute("data-open"));
  r.unmount();
});

test("app-layout: the menu starts as defaultOpen says, and a press is remembered in a cookie", async () => {
  const r = render(() => (
    <AppLayout defaultOpen={false}>
      <Bar />
      <Menu />
    </AppLayout>
  ));
  assert.equal(root().hasAttribute("data-open"), false);
  assert.doesNotMatch(document.cookie, /sidebar_state/);
  trigger("menu").click();
  await flush();
  assert.ok(root().hasAttribute("data-open"));
  assert.match(document.cookie, /sidebar_state=true/);
  r.unmount();
});

test("aside: its trigger opens and shuts it, tells the app, and says so aloud", async () => {
  const calls: boolean[] = [];
  const r = render(() => (
    <AppLayout onAsideOpenChange={(isOpen) => calls.push(isOpen)}>
      <Bar />
      <Aside>Facts</Aside>
    </AppLayout>
  ));
  await touch();
  assert.ok(root().hasAttribute("data-aside"));
  assert.equal(trigger("aside").getAttribute("aria-expanded"), "true");
  trigger("aside").click();
  await flush();
  assert.equal(root().hasAttribute("data-aside"), false);
  assert.equal(trigger("aside").getAttribute("aria-expanded"), "false");
  assert.match(document.cookie, /aside_state=false/);
  assert.ok(root().hasAttribute("data-open"), "the menu on the other side stays");
  trigger("aside").click();
  await flush();
  assert.deepEqual(calls, [false, true]);
  assert.equal(trigger("aside").getAttribute("aria-expanded"), "true", "also the second time");
  r.unmount();
});

test("aside: follows a signal both ways, and starts shut with defaultAsideOpen false", async () => {
  const open = signal(false);
  const r = render(() => (
    <AppLayout asideOpen={open}>
      <Bar />
      <Aside>Facts</Aside>
    </AppLayout>
  ));
  assert.equal(root().hasAttribute("data-aside"), false);
  open.set(true);
  await flush();
  assert.ok(root().hasAttribute("data-aside"));
  trigger("aside").click();
  await flush();
  assert.equal(open(), false);
  r.unmount();
  const shut = render(() => (
    <AppLayout defaultAsideOpen={false}>
      <Aside>Facts</Aside>
    </AppLayout>
  ));
  assert.equal(root().hasAttribute("data-aside"), false);
  shut.unmount();
});

test("useAppLayout: reads and moves both panels, and names itself outside of a layout", async () => {
  let controls!: Controls;
  const r = render(() => (
    <AppLayout>
      <Menu />
      <Aside>Facts</Aside>
      <Probe onReady={(ready) => (controls = ready)} />
    </AppLayout>
  ));
  const state = () => [controls.isOpen(), controls.isAsideOpen(), root().hasAttribute("data-open"), root().hasAttribute("data-aside")];
  assert.deepEqual(state(), [true, true, true, true]);
  controls.toggle();
  controls.toggleAside();
  await flush();
  assert.deepEqual(state(), [false, false, false, false]);
  controls.setOpen(true);
  controls.setAsideOpen(true);
  await flush();
  assert.deepEqual(state(), [true, true, true, true]);
  controls.closeMenu();
  await flush();
  assert.equal(controls.isOpen(), true, "beside the page the menu stays");
  r.unmount();
  assert.throws(() => render(() => <Probe onReady={() => {}} />), /useAppLayout outside AppLayout/);
});

test("shortcuts: mod+b moves the menu from anywhere on the page, the aside has keys only when asked", async () => {
  const r = render(() => (
    <AppLayout asideToggleShortcut="mod+shift+e">
      <Menu />
      <AppLayout.Page>
        <button id="inside">in</button>
      </AppLayout.Page>
      <Aside>Facts</Aside>
    </AppLayout>
  ));
  key(q("#inside")!, { key: "b", code: "KeyB", ctrlKey: true });
  await flush();
  assert.equal(root().hasAttribute("data-open"), false, "one press counts once, though root and window both hear it");
  key(document.body, { key: "b", code: "KeyB", ctrlKey: true });
  await flush();
  assert.ok(root().hasAttribute("data-open"));
  key(q("#inside")!, { key: "e", code: "KeyE", ctrlKey: true, shiftKey: true });
  await flush();
  assert.equal(root().hasAttribute("data-aside"), false);
  r.unmount();
});

test("shortcuts: false takes the keys of the menu away, and the aside has none by itself", async () => {
  const r = render(() => (
    <AppLayout toggleShortcut={false}>
      <Menu />
      <AppLayout.Page>
        <button id="inside">in</button>
      </AppLayout.Page>
      <Aside>Facts</Aside>
    </AppLayout>
  ));
  key(q("#inside")!, { key: "b", code: "KeyB", ctrlKey: true });
  key(q("#inside")!, { key: "e", code: "KeyE", ctrlKey: true, shiftKey: true });
  await flush();
  assert.ok(root().hasAttribute("data-open"));
  assert.ok(root().hasAttribute("data-aside"));
  r.unmount();
});

test("phone: the menu over the page has its own state, which neither the app's callback nor the cookie hears of", async () => {
  layoutWidth = PHONE;
  const phoneOpen = signal(false);
  const calls: boolean[] = [];
  let controls!: Controls;
  const r = render(() => (
    <AppLayout phoneOpen={phoneOpen} onOpenChange={(isOpen) => calls.push(isOpen)}>
      <Bar />
      <Menu />
      <Probe onReady={(ready) => (controls = ready)} />
    </AppLayout>
  ));
  await touch();
  assert.equal(controls.isPhone(), true);
  assert.equal(controls.isOpen(), false, "shut on arrival, though it stands open in a window");
  trigger("menu").click();
  await flush();
  assert.equal(phoneOpen(), true);
  assert.ok(root().hasAttribute("data-phone-open"));
  assert.equal(trigger("menu").getAttribute("aria-expanded"), "true");
  controls.closeMenu();
  await flush();
  assert.equal(root().hasAttribute("data-phone-open"), false);
  phoneOpen.set(true);
  await flush();
  assert.ok(root().hasAttribute("data-phone-open"), "the app opens it by its signal");
  assert.ok(root().hasAttribute("data-open"), "the menu of a window is as it was");
  assert.deepEqual(calls, []);
  assert.doesNotMatch(document.cookie, /sidebar_state/);
  r.unmount();
});

test("tablet: the aside over the page is apart from the one beside it", async () => {
  layoutWidth = TABLET;
  const open = signal(true);
  const calls: boolean[] = [];
  const r = render(() => (
    <AppLayout asideOpen={open} onAsideOpenChange={(isOpen) => calls.push(isOpen)}>
      <Bar />
      <Aside>Facts</Aside>
    </AppLayout>
  ));
  await touch();
  assert.equal(trigger("aside").getAttribute("aria-expanded"), "false");
  trigger("aside").click();
  await flush();
  assert.ok(root().hasAttribute("data-phone-aside"));
  assert.equal(trigger("aside").getAttribute("aria-expanded"), "true");
  assert.equal(open(), true);
  assert.deepEqual(calls, []);
  open.set(false);
  await flush();
  assert.equal(trigger("aside").getAttribute("aria-expanded"), "true", "the panel one sees is still open");
  r.unmount();
});

test("aside: phone hidden leaves it out where there is no room beside the page", () => {
  const phoneOf = (phone?: "sheet" | "hidden") => {
    const r = render(() => (
      <AppLayout>
        <Aside phone={phone}>Facts</Aside>
      </AppLayout>
    ));
    const value = q("aside")!.getAttribute("data-phone");
    r.unmount();
    return value;
  };
  assert.deepEqual([phoneOf(), phoneOf("hidden")], ["sheet", "hidden"]);
});

test("resizable: each edge is a separator that can be focused, with a name and its limits", () => {
  const r = render(() => (
    <AppLayout menuWidth={300} asideWidth="20rem">
      <Sidebar resizable minWidth={200} maxWidth={400}>
        <Sidebar.Content>x</Sidebar.Content>
      </Sidebar>
      <Aside resizable>Facts</Aside>
    </AppLayout>
  ));
  const [menu, aside] = [...document.querySelectorAll<HTMLElement>("[role=separator]")];
  const read = (edge: HTMLElement, ...names: string[]) => names.map((name) => edge.getAttribute(name));
  assert.deepEqual(read(menu!, "aria-label", "aria-orientation", "tabindex"), ["Resize menu", "vertical", "0"]);
  assert.deepEqual(read(menu!, "aria-valuemin", "aria-valuemax"), ["200", "400"]);
  assert.equal(aside!.getAttribute("aria-label"), "Resize details panel");
  assert.equal(root().style.getPropertyValue("--shell-menu-width"), "300px");
  assert.equal(root().style.getPropertyValue("--shell-aside-width"), "20rem");
  r.unmount();
});

test("resizable: off by itself, on both sides", () => {
  const r = render(() => (
    <AppLayout>
      <Menu />
      <Aside>Facts</Aside>
    </AppLayout>
  ));
  assert.equal(q("[role=separator]"), null);
  r.unmount();
});

test("title: screen readers skip it while it repeats the heading, and hear it when it always stands there", () => {
  const hiddenOf = (show?: "scroll" | "always") => {
    const r = render(() => (
      <AppLayout>
        <AppLayout.Title show={show}>Orders</AppLayout.Title>
      </AppLayout>
    ));
    const title = q("[data-slot=app-layout-title]")!;
    assert.equal(title.textContent, "Orders");
    const value = title.getAttribute("aria-hidden");
    r.unmount();
    return value;
  };
  assert.deepEqual([hiddenOf(), hiddenOf("always")], ["true", null]);
});

test("words and icons: labels replace ours, children and aria-label of a trigger win", () => {
  const r = render(() => (
    <AppLayout labels={{ menu: "Меню", menuButton: "Відкрити меню", resizeAside: "Ширина" }}>
      <Navbar>
        <Sidebar.Trigger />
        <Aside.Trigger aria-label="Facts" class="own">
          <span id="own-icon">i</span>
        </Aside.Trigger>
      </Navbar>
      <Menu />
      <Aside resizable aria-label="Facts of the order">
        x
      </Aside>
    </AppLayout>
  ));
  assert.equal(q("nav")!.getAttribute("aria-label"), "Меню");
  assert.equal(trigger("menu").getAttribute("aria-label"), "Відкрити меню");
  assert.ok(trigger("menu").querySelector("svg"), "our icon");
  assert.equal(q("[role=separator]")!.getAttribute("aria-label"), "Ширина");
  assert.equal(q("aside")!.getAttribute("aria-label"), "Facts of the order");
  assert.equal(trigger("aside").getAttribute("aria-label"), "Facts");
  assert.ok(trigger("aside").classList.contains("own"));
  assert.equal(trigger("aside").querySelector("svg"), null);
  assert.ok(trigger("aside").querySelector("#own-icon"));
  r.unmount();
});

test("navigate: a row goes through the router of the app, with the address it makes", async () => {
  const paths: string[] = [];
  const r = render(() => (
    <AppLayout navigate={(path) => paths.push(path)} useHref={(href) => `/app${href}`}>
      <Menu />
    </AppLayout>
  ));
  assert.equal(q("#home")!.getAttribute("href"), "/app/home");
  q("#home")!.dispatchEvent(new (window as unknown as { MouseEvent: typeof MouseEvent }).MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
  await flush();
  assert.deepEqual(paths, ["/home"]);
  r.unmount();
});

test("rememberedLayout: reads the cookies of the last visit in either form, and leaves out what it does not know", () => {
  assert.deepEqual(rememberedLayout("a=1; sidebar_state=false; aside_state=true; sidebar_width=310; aside_width=280"), {
    defaultOpen: false,
    defaultAsideOpen: true,
    menuWidth: 310,
    asideWidth: 280,
  });
  assert.deepEqual(rememberedLayout({ get: (name) => (name === "aside_state" ? "false" : undefined) }), { defaultAsideOpen: false });
  assert.deepEqual(rememberedLayout("sidebar_state=maybe; sidebar_width=wide"), {});
  assert.deepEqual(rememberedLayout(undefined), {});
});

test("app-layout: parts by name and by dot are the same", () => {
  assert.equal(AppLayout.Root, AppLayout);
  assert.equal(ui.AppLayoutRoot, AppLayout);
  assert.equal(AppLayout.Page, ui.AppLayoutPage);
  assert.equal(AppLayout.Status, ui.AppLayoutStatus);
  assert.equal(AppLayout.Title, ui.AppLayoutTitle);
  assert.equal(AppLayout.Toolbar, ui.AppLayoutToolbar);
  assert.equal(Aside.Root, Aside);
});
