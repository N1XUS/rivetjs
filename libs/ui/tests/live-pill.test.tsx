// DOM-target suite (happy-dom): `LivePill` with content of the app: scenes that come later, links, state deep inside.
// Motion and pulls: `libs/cdk/tests/scenes.browser.test.tsx` and the ui-docs examples.
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { Show } = await import("@rivetjs/runtime/dom");
const { LivePill, useLivePill } = await import("../src/components/live-pill/index.ts");

// Nothing flies here: a reduced motion page.
Object.assign(window, {
  matchMedia: (query: string) => ({ matches: query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {} }),
});
globalThis.matchMedia = (window as unknown as { matchMedia: typeof matchMedia }).matchMedia;
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as never;

const wait = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector: string) => document.querySelector(selector) as HTMLElement | null;
const onShow = () => [...document.querySelectorAll<HTMLElement>("[data-scene-name]")].filter((each) => !each.hidden).map((each) => each.dataset["sceneName"]);

let shown: { unmount(): void } | undefined;
afterEach(() => {
  shown?.unmount();
  shown = undefined;
});

test("a scene that comes later: hidden until its turn, then it comes and goes", async () => {
  const scene = signal("idle");
  const caller = signal<string | undefined>(undefined);
  shown = render(() => (
    <LivePill scene={scene} aria-label="Status">
      <LivePill.Part>
        <LivePill.Scene name="idle">Quiet</LivePill.Scene>
        <LivePill.Scene name="timer">4:12</LivePill.Scene>
        <Show when={caller()}>
          <LivePill.Scene name="call" label={`${caller()} calls`}>
            {caller()}
          </LivePill.Scene>
        </Show>
      </LivePill.Part>
    </LivePill>
  ));
  scene.set("timer");
  await wait();
  scene.set("idle");
  await wait();
  caller.set("Maya");
  await wait();
  assert.deepEqual(onShow(), ["idle"]);
  scene.set("call");
  await wait();
  assert.deepEqual(onShow(), ["call"]);
  assert.equal(q("[role=status]")!.textContent, "Maya calls");
  scene.set("timer");
  caller.set(undefined);
  await wait();
  assert.deepEqual(onShow(), ["timer"]);
  // Both at once.
  caller.set("Omar");
  scene.set("call");
  await wait();
  assert.deepEqual(onShow(), ["call"]);
});

test("state deep inside, a link, an own element, a press the app refuses", async () => {
  const Next = () => {
    const pill = useLivePill();
    return (
      <button type="button" id="next" onClick={() => pill.go("done")}>
        {pill.scene()}
      </button>
    );
  };
  let root: HTMLElement | undefined;
  shown = render(() => (
    <LivePill defaultScene="ride" ref={(element: HTMLElement) => (root = element)}>
      <LivePill.Part>
        <LivePill.Scene name="ride" label="Your ride" href="/ride" pressLabel="Open the map">
          <Next />
          <LivePill.Action name="stop" to="done" id="stop" onPress={(event) => event.preventDefault()}>
            Stop
          </LivePill.Action>
          <LivePill.Action name="map" icon={<i />} color="accent" render={(attributes) => <a {...attributes} id="map" href="/map" />}>
            Map
          </LivePill.Action>
        </LivePill.Scene>
        <LivePill.Scene name="done">There</LivePill.Scene>
      </LivePill.Part>
    </LivePill>
  ));
  assert.equal(root, q("[data-slot=live-pill]"));
  const link = q("[data-scene-press]")!;
  assert.deepEqual([link.tagName, link.getAttribute("href"), link.getAttribute("aria-label")], ["A", "/ride", "Open the map"]);
  assert.equal(q("#map")!.tagName, "A");
  assert.match(q("#map")!.className, /live-pill__action--accent/);
  assert.equal(q("#map")!.querySelector("[data-scene-item=label]")!.textContent, "Map");
  assert.ok(q("#map")!.querySelector("[data-scene-surface]"));
  assert.equal(q("#next")!.textContent!.trim(), "ride");
  q("#stop")!.click();
  await wait();
  assert.deepEqual(onShow(), ["ride"]);
  q("#next")!.click();
  await wait();
  assert.deepEqual(onShow(), ["done"]);
});

test("a scene outside says its name", () => {
  assert.throws(() => render(() => <LivePill.Scene name="a">A</LivePill.Scene>), /LivePill\.Scene outside LivePill/);
});

test("a live link keeps its element and the focus", async () => {
  const href = signal("/a");
  shown = render(() => (
    <LivePill scene="idle" aria-label="Status">
      <LivePill.Part>
        <LivePill.Scene name="idle" label="Order" href={href()}>
          Quiet
        </LivePill.Scene>
      </LivePill.Part>
    </LivePill>
  ));
  const link = q("a[data-scene-press]")!;
  link.focus();
  href.set("/b");
  await wait();
  assert.equal(q("a[data-scene-press]"), link);
  assert.equal(link.getAttribute("href"), "/b");
  assert.equal(document.activeElement, link);
});
