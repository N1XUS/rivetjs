// DOM-target suite (happy-dom): what the ui parts of `TicketStub`, `ZoomTile`, `Tour` and `StoryViewer` add to their cdk controllers:
// signals both ways, steps that are left out, faces that were seen, labels. Gestures and motion on a real browser:
// `libs/cdk/tests/{ticket-stub,zoom-tile,tour,story-viewer}.browser.test.tsx` and the ui-docs examples.
import { test } from "vitest";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { TicketStub, useTicketStub } = await import("../src/components/ticket-stub/index.ts");
const { ZoomTile } = await import("../src/components/zoom-tile/index.ts");
const { Tour } = await import("../src/components/tour/index.ts");
const { StoryViewer } = await import("../src/components/story-viewer/index.ts");

// Nothing flies here: a reduced motion page.
Object.assign(window, {
  matchMedia: (query: string) => ({ matches: query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {} }),
});
globalThis.matchMedia = (window as unknown as { matchMedia: typeof matchMedia }).matchMedia;
// happy-dom measures nothing.
Element.prototype.getBoundingClientRect = function (this: Element) {
  return { left: 10, top: 10, width: 80, height: 40, right: 90, bottom: 50, x: 10, y: 10, toJSON() {} } as DOMRect;
};

const wait = (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector: string) => document.querySelector(selector) as HTMLElement | null;
const key = (name: string) =>
  (document.activeElement ?? document.body).dispatchEvent(
    new (window as unknown as { KeyboardEvent: typeof KeyboardEvent }).KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }),
  );

const Ticket = (props: Omit<Parameters<typeof TicketStub>[0], "children">) => (
  <TicketStub {...props}>
    <TicketStub.Main>Low Tide</TicketStub.Main>
    <TicketStub.Stub>Tear</TicketStub.Stub>
  </TicketStub>
);

test("ticket stub: a click without a pointer tears it once, the signal is written, false is a new one", async () => {
  const isTorn = signal(false);
  const seen: boolean[] = [];
  let count = 0;
  const r = render(() => <Ticket isTorn={isTorn} onTornChange={(next) => seen.push(next)} onTear={() => void count++} labels={{ used: "Gone" }} />);
  q("[data-ticket-part]")!.click();
  await wait();
  assert.deepEqual([q("[data-ticket-stub]")!.dataset["state"], isTorn(), count, seen], ["used", true, 1, [true]]);
  assert.equal(q("[data-ticket-status]")!.textContent, "Gone");
  isTorn.set(false);
  await wait();
  assert.equal(q("[data-ticket-stub]")!.dataset["state"], "whole");
  assert.equal(count, 1);
  r.unmount();
});

test("ticket stub: used somewhere else it tears without asking; refused it says why", async () => {
  const isTorn = signal(false);
  let count = 0;
  let r = render(() => <Ticket isTorn={isTorn} onTear={() => void count++} />);
  isTorn.set(true);
  await wait();
  assert.deepEqual([q("[data-ticket-stub]")!.dataset["state"], count], ["used", 0]);
  r.unmount();
  r = render(() => <Ticket onTear={() => Promise.reject(new Error("no"))} labels={{ failed: "Offline" }} />);
  q("[data-ticket-part]")!.click();
  await wait();
  assert.deepEqual([q("[data-ticket-stub]")!.dataset["state"], q("[data-ticket-status]")!.textContent], ["failed", "Offline"]);
  r.unmount();
});

test("ticket stub: its state outside and inside, a new ticket by a button of the app, a stub that comes back", async () => {
  const states: string[] = [];
  const torn: boolean[] = [];
  const hasStub = signal(true);
  const reason = new Error("Sold twice");
  let isGood = false;
  const Desk = () => {
    const { state, tear, reset } = useTicketStub();
    return (
      <p>
        <b id="state">{state()}</b>
        <button id="tear" onClick={() => tear()} />
        <button id="reset" onClick={() => reset()} />
      </p>
    );
  };
  const r = render(() => (
    <TicketStub
      onTear={() => (isGood ? undefined : Promise.reject(reason))}
      onStateChange={(state, error) => states.push(error ? `${state}: ${(error as Error).message}` : state)}
      onTornChange={(next) => torn.push(next)}
      labels={{ failed: (error) => `${(error as Error).message}!` }}
    >
      <TicketStub.Main>Low Tide</TicketStub.Main>
      {hasStub() ? <TicketStub.Stub>Tear</TicketStub.Stub> : null}
      <Desk />
    </TicketStub>
  ));
  const text = (selector: string) => q(selector)!.textContent;
  q("#tear")!.click();
  await wait();
  assert.deepEqual([text("#state"), text("[data-ticket-status]"), states], ["failed", "Sold twice!", ["waiting", "failed: Sold twice"]]);
  isGood = true;
  q("#tear")!.click();
  await wait();
  assert.deepEqual([text("#state"), torn], ["used", [true]]);
  q("#reset")!.click();
  await wait();
  assert.deepEqual([text("#state"), torn, q("[data-ticket-stub]")!.dataset["state"]], ["whole", [true, false], "whole"]);
  hasStub.set(false);
  await wait();
  q("#tear")!.click();
  assert.equal(text("#state"), "whole");
  hasStub.set(true);
  await wait();
  q("[data-ticket-part]")!.click();
  await wait();
  assert.equal(text("#state"), "used");
  r.unmount();
});

test("ticket stub: without a stub it is simply used, and whole again", async () => {
  const isTorn = signal(false);
  const r = render(() => (
    <TicketStub isTorn={isTorn}>
      <TicketStub.Main>Low Tide</TicketStub.Main>
    </TicketStub>
  ));
  const root = q("[data-ticket-stub]")!;
  for (const next of [true, false]) {
    isTorn.set(next);
    await wait();
    assert.deepEqual([root.dataset["state"], root.hasAttribute("data-torn")], [next ? "used" : "whole", next]);
  }
  r.unmount();
});

test("zoom tile: Enter opens and closes, the function child hears that it is near", async () => {
  const log: boolean[] = [];
  const r = render(() => (
    <ZoomTile label="Zoom" onOpenChange={(isOpen) => log.push(isOpen)}>
      {(isNear) => <i id="near">{isNear() ? "near" : "far"}</i>}
    </ZoomTile>
  ));
  const handle = q("[data-zoom-handle]")!;
  assert.equal(handle.getAttribute("aria-label"), "Zoom");
  assert.equal(q("#near")!.textContent, "far");
  handle.click();
  await wait();
  assert.equal(handle.getAttribute("aria-expanded"), "true");
  assert.equal(q("[data-zoom-layer] #near") !== null, true);
  key("Escape");
  await wait();
  assert.deepEqual([handle.getAttribute("aria-expanded"), q("[data-zoom-layer]"), log], ["false", null, [true, false]]);
  assert.equal(q("[data-zoom-tile] #near")!.textContent, "far");
  r.unmount();
});

const STEPS = [
  { target: "#gone", title: "Not here", text: "Left out" },
  { target: "#one", title: "One", text: "First" },
  { target: "#hidden", title: "Hidden", text: "Left out" },
  { target: () => document.querySelector("#two"), title: "Two", text: "Second" },
  { target: "#gone", title: "Nor here", text: "Left out" },
];
test("tour: the text before is gone before the next one can be read", async () => {
  // Both stand on the same lines: at once they cannot be read.
  const code = await readFile(new URL("../src/components/tour/words.tsx", import.meta.url), "utf8");
  const recipe = /const NEXT_TEXT: TextAnimation = \{[^;]*delay: (\d+)[^;]*leave: \{ duration: (\d+), stagger: 0 \}/.exec(code);
  assert.ok(recipe, "the recipe of the text");
  assert.ok(Number(recipe[2]) - Number(recipe[1]) <= 20);
  assert.match(code, /<TextSwapRoot animation="status">\{step\(\)\.title as string\}/);
  assert.match(code, /<TextSwapRoot animation=\{NEXT_TEXT\}>\{step\(\)\.text as string\}/);
});

test("tour: steps without a target are left out, also of the count; the last one says Done", async () => {
  const isOpen = signal(false);
  const step = signal(0);
  const ends: string[] = [];
  const r = render(() => (
    <main>
      <button id="opener">Open</button>
      <b id="one" />
      <b id="hidden" style={{ visibility: "hidden" }} />
      <b id="two" />
      <Tour steps={STEPS} isOpen={isOpen} step={step} onEnd={(reason) => ends.push(reason)} />
    </main>
  ));
  q("#opener")!.focus();
  isOpen.set(true);
  await wait();
  const title = () => q("[data-slot=tour-title]")!.textContent;
  assert.match(title()!, /One/);
  assert.equal(step(), 1);
  assert.match(q("[data-slot=tour-note]")!.textContent!, /Step 1 of 2/);
  assert.equal(q("[data-slot=tour-dots]")!.children.length, 2);
  assert.equal(q("[data-slot=tour-back]")!.matches(":disabled, [data-disabled]"), true);
  assert.equal(document.activeElement?.getAttribute("data-slot"), "tour-next");
  key("ArrowRight");
  await wait();
  assert.match(title()!, /Two/);
  assert.equal(q("[data-slot=tour-next]")!.textContent, "Done");
  key("ArrowRight");
  await wait();
  assert.deepEqual([q("[data-tour]"), isOpen(), ends, document.activeElement?.id], [null, false, ["done"], "opener"]);
  isOpen.set(true);
  await wait();
  key("Escape");
  await wait();
  assert.deepEqual(ends, ["done", "closed"]);
  r.unmount();
});

const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";
const STORIES = [
  {
    id: "mia",
    name: "Mia",
    image: PNG,
    items: [
      { src: PNG, text: "Sand" },
      { src: PNG, text: "Sun" },
    ],
  },
  { id: "kai", name: "Kai", image: PNG, items: [{ src: PNG, text: "Cherries" }], isSeen: true },
];
test("story viewer: opens from a face, keys go on to the next person, seen faces change", async () => {
  const log: string[] = [];
  const r = render(() => <StoryViewer stories={STORIES} onSeen={(id) => log.push(`seen ${id}`)} onOpenChange={(id) => log.push(`open ${id}`)} />);
  const face = (id: string) => q(`[data-story-trigger=${id}]`)!;
  assert.deepEqual([face("mia").hasAttribute("data-seen"), face("kai").hasAttribute("data-seen")], [false, true]);
  assert.equal(face("mia").getAttribute("aria-label"), "Mia's story");
  face("mia").focus();
  face("mia").click();
  await wait();
  const caption = () => q("[data-slot=story-viewer-caption]")!.textContent!.trim();
  assert.equal(q("[role=dialog]")!.getAttribute("aria-label"), "Mia's story");
  assert.equal(caption(), "Sand");
  key("ArrowRight");
  await wait();
  assert.equal(caption(), "Sun");
  q("[data-slot=story-viewer-pause]")!.click();
  await wait();
  assert.equal(q("[data-slot=story-viewer-pause]")!.getAttribute("aria-label"), "Go on");
  key("ArrowRight");
  await wait();
  assert.equal(q("[role=dialog]")!.getAttribute("aria-label"), "Kai's story");
  assert.equal(face("mia").hasAttribute("data-seen"), true);
  key("Escape");
  await wait();
  assert.equal(q("[data-story-viewer]"), null);
  assert.deepEqual(log, ["open mia", "seen mia", "open kai", "seen kai", "open undefined"]);
  assert.equal(document.activeElement?.getAttribute("data-story-trigger"), "kai");
  r.unmount();
});
