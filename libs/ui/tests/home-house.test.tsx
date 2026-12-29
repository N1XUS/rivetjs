// DOM suite of a HomePlan with floors and layers on happy-dom: where a press goes, what is called back, where the focus lands.
// Drawing, the rail under a finger, zoom and where the focus goes (`:enabled` is unknown here) run in Chromium (cdk `home-house.browser.test.tsx` and the examples of the docs on resumed pages).
import { test } from "vitest";
import assert from "node:assert/strict";
import { installDom } from "./install-dom.ts";

const page = installDom() as unknown as Record<string, unknown>;
for (const name of ["getComputedStyle", "HTMLButtonElement", "KeyboardEvent"]) (globalThis as Record<string, unknown>)[name] ??= page[name];
// Its animations reject a promise when they are cancelled. Without them everything goes there at once.
(page.Element as { prototype: { animate?: unknown } }).prototype.animate = undefined;
globalThis.requestAnimationFrame ??= (callback) => setTimeout(() => callback(performance.now()), 16) as unknown as number;
globalThis.cancelAnimationFrame ??= (id) => clearTimeout(id);
(globalThis as { CSS?: unknown }).CSS ??= { escape: (text: string) => text };

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { HOUSE } = await import("../../cdk/tests/house-fixture.ts");
const { HomePlan, useHomePlan } = await import("../src/components/home-plan/index.ts");

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const get = (container: ParentNode, selector: string): HTMLElement => {
  const element = container.querySelector<HTMLElement>(selector);
  assert.ok(element, `no ${selector}`);
  return element;
};
const nameOf = (container: ParentNode): string => get(container, "[data-slot=home-plan-title] .home-plan__name").textContent!.trim();
const key = (element: HTMLElement, name: string) =>
  element.dispatchEvent(new (page.KeyboardEvent as typeof KeyboardEvent)("keydown", { key: name, bubbles: true, cancelable: true }));

test("a floor button goes to its floor, tells the app once and leaves an open room", async () => {
  const floors: string[] = [];
  const rooms: (string | null)[] = [];
  const { container, unmount } = render(() => (
    <HomePlan plan={HOUSE} defaultRoom="a" onFloorChange={(id) => floors.push(id)} onRoomChange={(id) => rooms.push(id)} />
  ));
  get(container, "[data-home-plan-pick=up]").click();
  await flush();
  assert.deepEqual([floors, rooms], [["up"], [null]]);
  assert.equal(nameOf(container), "Upstairs");
  get(container, "[data-home-plan-pick=up]").click();
  await flush();
  assert.deepEqual(floors, ["up"], "the same floor again is no change");
  unmount();
});

test("stairs open the room at their other end, on its floor", async () => {
  const { container, unmount } = render(() => <HomePlan plan={HOUSE} defaultRoom="b" />);
  const stairs = get(container, "[data-home-plan-stairs='b d']");
  assert.match(stairs.textContent!, /Upstairs/);
  stairs.focus();
  stairs.click();
  await flush();
  assert.equal(get(container, "[data-slot=home-plan]").dataset.room, "d");
  assert.equal(get(container, "[data-home-plan-pick=up]").getAttribute("aria-checked"), "true");
  get(container, "[data-home-plan-back]").click();
  await flush();
  assert.equal(nameOf(container), "Upstairs");
  unmount();
});

test("whole house: a floor of it is a button that goes there", async () => {
  const { container, unmount } = render(() => <HomePlan plan={HOUSE} />);
  get(container, "[data-home-plan-whole]").click();
  await flush();
  assert.equal(nameOf(container), "Whole house");
  assert.equal(get(container, "[data-home-plan-pick=down]").getAttribute("aria-checked"), "false");
  const floor = get(container, "[data-home-plan-floor=up]");
  assert.equal(floor.hidden, false);
  floor.focus();
  floor.click();
  await flush();
  assert.equal(get(container, "[data-home-plan-whole]").getAttribute("aria-pressed"), "false");
  unmount();
});

test("arrow keys on the rail go one floor and stop at the ends, one button is in the tab order", async () => {
  const { container, unmount } = render(() => <HomePlan plan={HOUSE} />);
  const [down, up] = [get(container, "[data-home-plan-pick=down]"), get(container, "[data-home-plan-pick=up]")];
  assert.deepEqual([down.tabIndex, up.tabIndex], [0, -1]);
  down.focus();
  key(down, "ArrowUp");
  await flush();
  assert.equal(document.activeElement, up);
  assert.deepEqual([down.tabIndex, up.tabIndex], [-1, 0]);
  key(up, "ArrowUp");
  await flush();
  assert.equal(up.getAttribute("aria-checked"), "true");
  key(up, "Home");
  await flush();
  assert.equal(down.getAttribute("aria-checked"), "true");
  unmount();
});

test("controlled: the app holds floor and whole house, a signal is written, a function only asked", async () => {
  const floor = signal("down");
  const asked: string[] = [];
  const first = render(() => <HomePlan plan={HOUSE} floor={floor} />);
  get(first.container, "[data-home-plan-pick=up]").click();
  await flush();
  assert.equal(floor(), "up");
  first.unmount();
  const second = render(() => <HomePlan plan={HOUSE} floor={() => "down"} onFloorChange={(id) => asked.push(id)} />);
  get(second.container, "[data-home-plan-pick=up]").click();
  await flush();
  assert.deepEqual(asked, ["up"]);
  assert.equal(nameOf(second.container), "Downstairs");
  second.unmount();
});

test("dots: light on, no answer, nothing; the word of a floor says the same", async () => {
  const states = signal<Record<string, { value: number; isUnanswered?: boolean }>>({ three: { value: 0.5 } });
  const { container, unmount } = render(() => <HomePlan plan={HOUSE} states={states() as never} />);
  const dot = (id: string) => get(container, `[data-home-plan-pick=${id}] [data-slot=home-plan-dot]`).dataset.lit;
  assert.deepEqual([dot("up"), dot("down")], ["on", undefined]);
  states.set({ door: { value: 0, isUnanswered: true } });
  await flush();
  assert.deepEqual([dot("up"), dot("down")], [undefined, "lost"]);
  assert.equal(get(container, "[data-home-plan-pick=down]").getAttribute("aria-label"), "Downstairs, No answer from one device");
  unmount();
});

test("a thing of a layer: pressed with its room, its name follows a signal, it goes with its floor", async () => {
  const isOn = signal(true);
  const presses: (string | null)[] = [];
  const layer = {
    things: [
      {
        box: [10, 10, 20, 20] as const,
        room: "a",
        label: () => (isOn() ? "On" : "Off"),
        draw() {},
        onPress: ({ room }: { room: string | null }) => (presses.push(room), isOn.set(false)),
      },
    ],
  };
  const { container, unmount } = render(() => <HomePlan plan={HOUSE} layers={[layer]} />);
  const thing = get(container, "[data-home-plan-thing]");
  thing.click();
  await flush();
  assert.deepEqual(presses, [null]);
  assert.equal(thing.getAttribute("aria-label"), "Off");
  get(container, "[data-home-plan-pick=up]").click();
  await flush();
  assert.equal(thing.hidden, true);
  unmount();
});

test("own floor buttons and an own part keep the behaviour", async () => {
  const Where = () => {
    const home = useHomePlan();
    return <output>{home.floor()?.name}</output>;
  };
  const { container, unmount } = render(() => (
    <HomePlan plan={HOUSE}>
      <HomePlan.FloorPicker>
        {(floor) => (
          <HomePlan.FloorButton floor={floor()} isLit={floor().id === "up"}>
            {(state) => (
              <>
                <b>{state.floor()?.name}</b>
                {state.defaultChildren()}
              </>
            )}
          </HomePlan.FloorButton>
        )}
      </HomePlan.FloorPicker>
      <Where />
    </HomePlan>
  ));
  const up = get(container, "[data-home-plan-pick=up]");
  assert.equal(up.querySelector("b")!.textContent, "Upstairs");
  assert.equal(get(up, "[data-slot=home-plan-dot]").dataset.lit, "on");
  up.click();
  await flush();
  assert.equal(get(container, "output").textContent, "Upstairs");
  assert.equal(up.getAttribute("aria-checked"), "true");
  unmount();
});
