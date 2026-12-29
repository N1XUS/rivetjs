// DOM-target suite of `Navbar` on happy-dom: a bar alone brings its own root, one in an `AppLayout` uses that one; links written once
// (current page live, external, reload, router of the app), the button and the signal of the links on a phone, `useNavbar`, height,
// width and place. Escape, focus, scroll lock and the bar on a scroll need a real page: `tests-components/navbar.test.ts`.
import { afterEach, beforeEach, test } from "vitest";
import assert from "node:assert/strict";
import type { Signal } from "@rivetjs/reactivity";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();

const { cleanup, render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { AppLayout } = await import("../src/components/app-layout/index.ts");
const parts = await import("../src/components/navbar/index.ts");
const { Navbar, useNavbar } = parts;

/** happy-dom lays nothing out: every element says it is as wide as a phone. */
Object.defineProperty(window.HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 390 });

const flush = () => new Promise((r) => setTimeout(r, 20));
const q = (sel: string) => document.querySelector(sel) as HTMLElement | null;
const root = () => q("[data-lone]")!;
const isOpen = () => root().hasAttribute("data-phone-open");
const press = async (element: HTMLElement) => {
  element.dispatchEvent(new (window as unknown as { MouseEvent: typeof MouseEvent }).MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
  await flush();
};

interface FixtureProps {
  menuOpen?: Signal<boolean>;
  current?: () => boolean;
  navigate?: (path: string) => void;
  onAction?: () => void;
}

const Fixture = (props: FixtureProps) => (
  <Navbar id="bar" menuOpen={props.menuOpen} navigate={props.navigate}>
    <Navbar.Trigger id="trigger" />
    <Navbar.Brand href="/">Acme</Navbar.Brand>
    <Navbar.Content>
      <Navbar.Item id="docs" href="/docs" isCurrent={props.current ?? true}>
        Docs
      </Navbar.Item>
      <Navbar.Item id="outside" href="https://example.com">
        External
      </Navbar.Item>
      <Navbar.Item id="reload" href="/legacy" forceReload>
        Legacy
      </Navbar.Item>
      <Navbar.Item id="action" onPress={() => props.onAction?.()}>
        Action
      </Navbar.Item>
    </Navbar.Content>
    <Navbar.Spacer />
    <Navbar.Label>Beta</Navbar.Label>
    <Navbar.Separator />
  </Navbar>
);

/** A test that failed half way leaves its layout, and that one would hear the keys of the next test. */
afterEach(() => cleanup());
beforeEach(() => {
  document.body.innerHTML = "";
});

test("navbar: a bar alone is a header with its links in a named nav, each of them once", () => {
  const r = render(() => <Fixture />);
  assert.equal(q("#bar")!.tagName, "HEADER");
  assert.equal(q("nav")!.getAttribute("aria-label"), "Main");
  assert.equal(document.querySelectorAll('a[href="/docs"]').length, 1);
  assert.equal(q("nav a")!.closest("li")!.parentElement!.tagName, "UL");
  assert.equal(q("[data-slot=navbar-brand] a")!.getAttribute("href"), "/");
  assert.equal(q("[data-slot=navbar-label]")!.textContent, "Beta");
  for (const slot of ["spacer", "separator"]) assert.equal(q(`[data-slot=navbar-${slot}]`)!.getAttribute("aria-hidden"), "true", slot);
  assert.equal(isOpen(), false);
  r.unmount();
});

test("navbar: inside an AppLayout the bar brings no root of its own", () => {
  const r = render(() => (
    <AppLayout>
      <Navbar id="bar">
        <Navbar.Brand>Acme</Navbar.Brand>
      </Navbar>
    </AppLayout>
  ));
  assert.equal(root(), null);
  assert.equal(q("#bar")!.parentElement, q("[data-slot=app-layout]"));
  assert.equal(q("[data-slot=navbar-brand] a"), null, "no address, no link");
  r.unmount();
});

test("navbar: place, width, height, size, look and what a scroll does", () => {
  const r = render(() => (
    <Navbar id="bar" class="own" position="static" maxWidth="xl" height="5rem" size="sm" variant="cards" whenScrolled="hide">
      <Navbar.Brand>Acme</Navbar.Brand>
    </Navbar>
  ));
  const read = (name: string) => q("#bar")!.getAttribute(`data-${name}`);
  assert.deepEqual([read("position"), read("max-width"), read("when-scrolled")], ["static", "xl", "hide"]);
  assert.ok(q("#bar")!.classList.contains("own"));
  assert.equal(root().style.getPropertyValue("--shell-bar"), "5rem");
  assert.deepEqual([root().dataset.size, root().dataset.variant, root().dataset.lone], ["sm", "cards", "static"]);
  r.unmount();
  const usual = render(() => <Navbar id="bar">x</Navbar>);
  assert.deepEqual([read("position"), read("max-width"), read("when-scrolled")], ["sticky", "full", "stay"]);
  assert.equal(root().dataset.lone, "sticky");
  usual.unmount();
});

test("navbar items: links and buttons, the current one live, another site in its own tab, a reload when asked", async () => {
  const isCurrent = signal(true);
  let pressed = 0;
  const r = render(() => <Fixture current={() => isCurrent()} onAction={() => pressed++} />);
  assert.deepEqual(
    ["#docs", "#outside", "#reload", "#action"].map((sel) => q(sel)!.tagName),
    ["A", "A", "A", "BUTTON"],
  );
  assert.equal(q("#docs")!.getAttribute("aria-current"), "page");
  isCurrent.set(false);
  await flush();
  assert.equal(q("#docs")!.hasAttribute("aria-current"), false);
  assert.deepEqual([q("#outside")!.getAttribute("target"), q("#outside")!.getAttribute("rel")], ["_blank", "noopener noreferrer"]);
  assert.ok(q("#reload")!.hasAttribute("data-rivet-reload"));
  await press(q("#action")!);
  assert.equal(pressed, 1);
  r.unmount();
});

test("navbar on a phone: the button opens and shuts the links and says so, a press on a link shuts them", async () => {
  const r = render(() => <Fixture />);
  const trigger = q("#trigger")!;
  assert.equal(trigger.getAttribute("aria-label"), "Menu");
  assert.equal(trigger.querySelector("svg"), null, "two lines that become a cross, no icon");
  await press(trigger);
  assert.equal(isOpen(), true);
  assert.equal(trigger.querySelector("[data-open=true]") !== null, true, "the lines are a cross");
  await press(trigger);
  assert.equal(isOpen(), false);
  await press(trigger);
  await press(q("#action")!);
  assert.equal(isOpen(), true, "open for a moment more, so the pressed link is seen");
  await new Promise((resolve) => setTimeout(resolve, 300));
  assert.equal(isOpen(), false);
  r.unmount();
});

test("navbar on a phone: own icon in place of the lines", () => {
  const r = render(() => (
    <Navbar>
      <Navbar.Trigger id="trigger" aria-label="Links">
        <span id="own">=</span>
      </Navbar.Trigger>
    </Navbar>
  ));
  assert.equal(q("#trigger")!.getAttribute("aria-label"), "Links");
  assert.equal(q("#trigger")!.children.length, 1);
  assert.ok(q("#trigger #own"));
  r.unmount();
});

/** Hands the controls of the bar around it to the test. */
const Probe = (props: { onReady: (controls: ReturnType<typeof useNavbar>) => void }) => {
  props.onReady(useNavbar());
  return null;
};

test("navbar: menuOpen follows and is written, useNavbar reads and moves it, and names itself outside of a bar", async () => {
  const open = signal(false);
  let controls!: ReturnType<typeof useNavbar>;
  const r = render(() => (
    <Navbar menuOpen={open}>
      <Navbar.Trigger id="trigger" />
      <Probe onReady={(ready) => (controls = ready)} />
    </Navbar>
  ));
  open.set(true);
  await flush();
  assert.equal(isOpen(), true);
  assert.equal(controls.isMenuOpen(), true);
  // Nobody has touched the bar yet: the button says so all the same.
  assert.equal(q("#trigger")!.getAttribute("aria-expanded"), "true");
  controls.setMenuOpen(false);
  await flush();
  assert.deepEqual([open(), isOpen()], [false, false]);
  await press(q("#trigger")!);
  assert.equal(open(), true);
  r.unmount();
  assert.throws(() => render(() => <Probe onReady={() => {}} />), /useNavbar outside AppLayout/);
});

test("navbar: a link goes through the router of the app", async () => {
  const paths: string[] = [];
  const r = render(() => <Fixture navigate={(path) => paths.push(path)} />);
  await press(q("#docs")!);
  assert.deepEqual(paths, ["/docs"]);
  r.unmount();
});

test("navbar: words of the app reach the button, the nav and More", () => {
  const r = render(() => (
    <Navbar labels={{ menu: "Розділи", menuButton: "Меню", more: "Ще" }}>
      <Navbar.Trigger id="trigger" />
      <Navbar.Content>
        <Navbar.Item href="/a">A</Navbar.Item>
      </Navbar.Content>
    </Navbar>
  ));
  assert.equal(q("nav")!.getAttribute("aria-label"), "Розділи");
  assert.equal(q("#trigger")!.getAttribute("aria-label"), "Меню");
  assert.equal(q("[data-shell-more]")!.textContent, "Ще");
  r.unmount();
});

test("navbar: parts by name and by dot are the same", () => {
  assert.equal(Navbar.Root, Navbar);
  assert.equal(parts.NavbarRoot, Navbar);
  assert.equal(Navbar.Item, parts.NavbarItem);
  assert.equal(Navbar.Trigger, parts.NavbarTrigger);
});
