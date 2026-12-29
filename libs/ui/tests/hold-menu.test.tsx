// What an app puts around, into and beside `HoldMenu` and `HoldFan`: links in an item, a trigger and actions of its own, a visible
// button, state deep inside, handlers that come first.
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom() as unknown as Window & typeof globalThis;
// Nothing flies here: a reduced motion page.
Object.assign(window, {
  matchMedia: (query: string) => ({ matches: query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {} }),
});
globalThis.matchMedia = (window as unknown as { matchMedia: typeof matchMedia }).matchMedia;
globalThis.CSS ??= { escape: (text: string) => text } as typeof CSS;
const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { HoldMenu, useHoldMenu } = await import("../src/components/hold-menu/index.ts");
const { HoldFan } = await import("../src/components/hold-fan/index.ts");

let shown: { unmount(): void } | undefined;
afterEach(() => {
  shown?.unmount();
  shown = undefined;
  document.body.innerHTML = "";
});
const q = (selector: string) => document.querySelector<HTMLElement>(selector);
const wait = (ms = 40) => new Promise((resolve) => setTimeout(resolve, ms));
const isOpen = () => q("[data-hold-layer][data-open]") !== null;
const rightClick = (target: Element) => {
  const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 5, clientY: 5 });
  target.dispatchEvent(event);
  return event;
};
const press = (target: Element, key: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

test("an area: no button itself, links keep their press, its button opens and gets the focus back", async () => {
  let followed = 0;
  let area: HTMLElement | undefined;
  shown = render(() => (
    <HoldMenu>
      <HoldMenu.Area id="message" class="mine" ref={(element: HTMLElement) => (area = element)}>
        <a
          id="link"
          href="#there"
          onClick={(event) => {
            event.preventDefault();
            followed++;
          }}
        >
          Map
        </a>
        <HoldMenu.Button aria-label="Actions of the message" />
      </HoldMenu.Area>
      <HoldMenu.Menu aria-label="Message">
        <HoldMenu.Item>Copy</HoldMenu.Item>
      </HoldMenu.Menu>
    </HoldMenu>
  ));
  assert.equal(area?.id, "message");
  assert.equal(area?.localName, "div");
  assert.equal(area?.className, "hold-menu__area mine");
  assert.equal(area?.hasAttribute("aria-haspopup"), false);
  q("#link")!.click();
  area!.click();
  await wait();
  assert.equal(followed, 1);
  assert.equal(isOpen(), false);

  const button = q("[data-hold-button]")!;
  assert.equal(button.getAttribute("aria-label"), "Actions of the message");
  assert.equal(button.getAttribute("aria-haspopup"), "menu");
  button.focus();
  button.click();
  await wait();
  assert.equal(isOpen(), true);
  assert.equal(button.getAttribute("aria-expanded"), "true");
  assert.equal(document.activeElement?.textContent, "Copy");
  press(document.activeElement!, "Escape");
  await wait();
  assert.equal(isOpen(), false);
  assert.equal(document.activeElement, button);
});

test("a trigger that is a link goes where it goes; its other ways open the menu", async () => {
  shown = render(() => (
    <HoldMenu>
      <HoldMenu.Trigger
        class="mine"
        render={({ children, ...attrs }) => (
          <a {...(attrs as object)} id="photo" href="#photo">
            {children}
          </a>
        )}
      >
        Photo
      </HoldMenu.Trigger>
      <HoldMenu.Menu>
        <HoldMenu.Item>Copy</HoldMenu.Item>
      </HoldMenu.Menu>
    </HoldMenu>
  ));
  const link = q("#photo")!;
  assert.equal(link.localName, "a");
  assert.equal(link.className, "hold-menu__trigger mine");
  assert.equal(link.textContent, "Photo");
  link.click();
  await wait();
  assert.equal(isOpen(), false);
  assert.equal(rightClick(link).defaultPrevented, true);
  await wait();
  assert.equal(isOpen(), true);
  assert.equal(link.getAttribute("aria-expanded"), "true");
});

test("actions: a link, an own element, a disabled link", async () => {
  const log: string[] = [];
  // After every handler of the page: what the browser would do.
  const follow = (event: Event) => {
    const link = (event.target as Element).closest("a");
    if (link && !event.defaultPrevented) log.push(`to ${link.getAttribute("href")}`);
    event.preventDefault();
  };
  window.addEventListener("click", follow);
  shown = render(() => (
    <HoldMenu>
      <HoldMenu.Trigger id="t">Photo</HoldMenu.Trigger>
      <HoldMenu.Menu backdropClass="veil">
        <HoldMenu.Item href="#one" onAction={() => log.push("one")}>
          One
        </HoldMenu.Item>
        <HoldMenu.Item href="#off" isDisabled onAction={() => log.push("off")}>
          Off
        </HoldMenu.Item>
        <HoldMenu.Item onAction={() => log.push("two")} render={({ children, ...attrs }) => <span {...(attrs as object)}>{children}</span>}>
          Two
        </HoldMenu.Item>
      </HoldMenu.Menu>
    </HoldMenu>
  ));
  q("#t")!.click();
  await wait();
  assert.match(q("[data-hold-backdrop]")!.className, /hold-menu__backdrop veil/);
  const items = () => [...document.querySelectorAll<HTMLElement>("[data-hold-item]")];
  assert.deepEqual(
    items().map((item) => `${item.localName} ${item.getAttribute("role")} ${item.textContent}`),
    ["a menuitem One", "a menuitem Off", "span menuitem Two"],
  );
  items()[1]!.click();
  assert.deepEqual(log, []);
  assert.equal(isOpen(), true);
  items()[0]!.click();
  assert.deepEqual(log, ["one", "to #one"]);
  assert.equal(isOpen(), false);
  await wait(500);
  q("#t")!.click();
  await wait();
  items()[2]!.click();
  assert.deepEqual(log, ["one", "to #one", "two"]);
  window.removeEventListener("click", follow);
});

test("state deep inside, and handlers of the app before ours", async () => {
  const isStopped = signal(true);
  const seen: string[] = [];
  const Deep = () => {
    const menu = useHoldMenu();
    return (
      <button type="button" id="deep" onClick={() => menu.open()}>
        {menu.isOpen() ? "open" : "closed"}
      </button>
    );
  };
  const stop = (event: Event) => {
    seen.push(event.type);
    if (isStopped()) event.preventDefault();
  };
  shown = render(() => (
    <HoldMenu>
      <HoldMenu.Area id="area" onContextMenu={stop} onKeyDown={stop} onPointerDown={(event) => seen.push(event.type)}>
        <Deep />
      </HoldMenu.Area>
      <HoldMenu.Menu aria-label="Actions">
        <HoldMenu.Item>Copy</HoldMenu.Item>
      </HoldMenu.Menu>
    </HoldMenu>
  ));
  rightClick(q("#area")!);
  press(q("#area")!, "ContextMenu");
  q("#area")!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, isPrimary: true, button: 0 }));
  await wait();
  assert.deepEqual(seen, ["contextmenu", "keydown", "pointerdown"]);
  assert.equal(isOpen(), false);
  window.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, isPrimary: true }));
  isStopped.set(false);
  press(q("#area")!, "ContextMenu");
  await wait();
  assert.equal(isOpen(), true);
  assert.equal(q("#deep")!.textContent, "open");
});

test("the fan: a name for an action that says more; parts say where they belong", async () => {
  shown = render(() => (
    <HoldFan>
      <HoldFan.Trigger id="t">Photo</HoldFan.Trigger>
      <HoldFan.Menu>
        <HoldFan.Item icon={<i />} textValue="Keep">
          Keep it, 12 others did
        </HoldFan.Item>
      </HoldFan.Menu>
    </HoldFan>
  ));
  q("#t")!.click();
  await wait();
  assert.equal(q("[data-hold-word]")!.textContent, "Keep");
  assert.throws(() => render(() => <HoldFan.Button />), /HoldFan\.Button outside HoldFan/);
  assert.throws(() => render(() => <HoldMenu.Area>x</HoldMenu.Area>), /HoldMenu\.Area outside HoldMenu/);
  assert.throws(() => useHoldMenu(), /useHoldMenu outside HoldMenu/);
});
