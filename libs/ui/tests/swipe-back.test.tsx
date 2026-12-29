// DOM suite: the way back from the app's own parts, a link as the back button, refs and handlers. No layout and no animations here:
// the movement and the focus are covered by libs/cdk/tests/swipe-back.browser.test.tsx.
import { test } from "vitest";
import assert from "node:assert/strict";
import { signal } from "@rivetjs/reactivity";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
(window as unknown as { matchMedia: unknown }).matchMedia = (query: string) => ({ matches: query.includes("reduce") });
(globalThis as unknown as { matchMedia: unknown }).matchMedia = (window as unknown as { matchMedia: unknown }).matchMedia;
const { render, flush } = await import("@rivetjs/runtime/testing");
const { SwipeBack, useSwipeBack } = await import("../src/components/swipe-back/index.ts");

const settle = async () => {
  for (let i = 0; i < 6; i++) await flush();
};
const Done = () => {
  const page = useSwipeBack();
  return (
    <button id="done" onClick={page.back}>
      {page.isOpen() ? "Done" : "Gone"}
    </button>
  );
};

test("swipe back: a button of the app anywhere in the page goes back", async () => {
  const isOpen = signal(true);
  const r = render(() => (
    <SwipeBack isOpen={isOpen()} onBack={() => isOpen.set(false)}>
      <SwipeBack.Page>
        <Done />
      </SwipeBack.Page>
    </SwipeBack>
  ));
  const done = r.container.querySelector<HTMLElement>("#done")!;
  assert.equal(done.textContent, "Done");
  done.click();
  await settle();
  assert.equal(isOpen(), false);
  assert.equal(done.textContent, "Gone");
});

test("swipe back: without isOpen the same button works too, for a page around a router", async () => {
  let calls = 0;
  const r = render(() => (
    <SwipeBack onBack={() => void calls++}>
      <SwipeBack.Page>
        <Done />
      </SwipeBack.Page>
    </SwipeBack>
  ));
  r.container.querySelector<HTMLElement>("#done")!.click();
  await settle();
  assert.equal(calls, 1);
});

test("swipe back: in a stack the button on the page below belongs to the SwipeBack around it", async () => {
  const depth = signal(1);
  const asked: string[] = [];
  const r = render(() => (
    <SwipeBack isOpen={depth() > 0} onBack={() => void (asked.push("outer"), depth.set(0))}>
      <SwipeBack.Page>
        <SwipeBack isOpen={depth() > 1} onBack={() => void asked.push("inner")}>
          <SwipeBack.Under>
            <SwipeBack.Button id="first" />
            <Done />
          </SwipeBack.Under>
          <SwipeBack.Page>Second</SwipeBack.Page>
        </SwipeBack>
      </SwipeBack.Page>
    </SwipeBack>
  ));
  assert.equal(r.container.querySelector("#done")!.textContent, "Done");
  r.container.querySelector<HTMLElement>("#first")!.click();
  await settle();
  assert.deepEqual(asked, ["outer"]);
  assert.equal(r.container.querySelector("#done")!.textContent, "Gone");
});

test("swipe back: the back button as a link takes the way back, and leaves a click with Ctrl to the browser", async () => {
  let calls = 0;
  const r = render(() => (
    <SwipeBack onBack={() => void calls++}>
      <SwipeBack.Page>
        <SwipeBack.Button aria-label="All notes" class="mine" render={(props) => <a {...props} href="/notes" />} />
      </SwipeBack.Page>
    </SwipeBack>
  ));
  const link = r.container.querySelector<HTMLAnchorElement>("a")!;
  assert.equal(link.getAttribute("aria-label"), "All notes");
  assert.match(link.className, /swipe-back__button.* mine/);
  assert.ok(link.hasAttribute("data-swipe-back-button"));
  assert.ok(link.querySelector("svg"));
  const click = (init: MouseEventInit = {}): boolean => {
    const event = new window.MouseEvent("click", { bubbles: true, cancelable: true, ...init } as never) as unknown as MouseEvent;
    link.dispatchEvent(event);
    return event.defaultPrevented;
  };
  // Prevented here, after our own handler has run, so the fake browser stays on its page.
  assert.equal(click(), true);
  await settle();
  assert.equal(calls, 1);
  assert.equal(click({ ctrlKey: true }), false);
  await settle();
  assert.equal(calls, 1);
});

test("swipe back: the app's own click may keep the page", async () => {
  let calls = 0;
  const r = render(() => (
    <SwipeBack onBack={() => void calls++}>
      <SwipeBack.Page>
        <SwipeBack.Button onClick={(event) => event.preventDefault()} />
      </SwipeBack.Page>
    </SwipeBack>
  ));
  r.container.querySelector<HTMLElement>("button")!.click();
  await settle();
  assert.equal(calls, 0);
});

test("swipe back: every part gives its element, a part outside says so", () => {
  const seen: Record<string, HTMLElement> = {};
  const r = render(() => (
    <SwipeBack ref={(element) => (seen.root = element)}>
      <SwipeBack.Under ref={(element) => (seen.under = element)}>List</SwipeBack.Under>
      <SwipeBack.Page ref={(element) => (seen.page = element)}>
        <SwipeBack.Button ref={(element) => (seen.button = element)} />
        <SwipeBack.Layer ref={(element) => (seen.layer = element)} />
      </SwipeBack.Page>
    </SwipeBack>
  ));
  assert.deepEqual(
    Object.entries(seen).map(([name, element]) => [name, element.getAttribute("data-slot"), r.container.contains(element)]),
    ["root", "under", "page", "button", "layer"].map((name) => [name, name === "root" ? "swipe-back" : `swipe-back-${name}`, true]),
  );
  assert.throws(() => render(() => <SwipeBack.Button />), /SwipeBack\.Button outside SwipeBack/);
});
