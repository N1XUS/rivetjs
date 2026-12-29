// DOM suite of `RoverMap` on happy-dom: choosing, sentences, buttons, late and failed answers. The map itself runs in Chromium (cdk
// `rover-map.browser.test.tsx`, `home-map.browser.test.tsx`), and on resumed pages in the examples of the docs.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
// Texts change at once.
globalThis.matchMedia = ((media: string) => ({ media, matches: true })) as unknown as typeof matchMedia;

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { RoverMap, RoverMapRoot } = await import("../src/components/rover-map/index.ts");
const { HOME } = await import("../../cdk/tests/home-fixture.ts");
type Robot = import("../src/components/rover-map/index.ts").RoverRobot;
type Props = import("../src/components/rover-map/index.ts").RoverMapProps;

const flush = () => new Promise((r) => setTimeout(r, 0));
const VACUUM: Robot = { id: "v", name: "Vacuum", state: "idle", dock: [168, 218], order: [] };
const MOWER: Robot = { id: "m", name: "Mower", place: "garden", state: "idle", dock: [-34, 320], order: [] };

const live = (robots: () => Robot[]): Pick<Props, "robots"> => ({
  get robots() {
    return robots();
  },
});

function mount(given: Partial<Props> = {}) {
  const robots = signal<Robot[]>([VACUUM, MOWER]);
  const heard: string[] = [];
  const change = (id: string, to: Partial<Robot>) => robots.set(robots().map((one) => (one.id === id ? { ...one, ...to } : one)));
  const { container } = render(() => (
    <RoverMap
      plan={HOME}
      robots={robots()}
      onOrderChange={(id, order) => {
        heard.push(`${id}: ${order.join(" ")}`);
        change(id, { state: "idle", order });
      }}
      onStart={(id) => void heard.push(`start ${id}`)}
      onPause={(id) => void heard.push(`pause ${id}`)}
      onDock={(id) => void heard.push(`dock ${id}`)}
      onRobotChange={(id) => heard.push(`look ${id}`)}
      {...given}
    />
  ));
  const root = container.querySelector<HTMLElement>("[data-slot=rover-map]")!;
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const part = (id: string) => find<HTMLButtonElement>(`[data-home-map-part=${id}]`);
  const says = () => {
    const swap = find(".rover-map__line").firstElementChild!;
    return (swap.querySelector("[data-current]") ?? swap).textContent!.replaceAll("\u202f", " ").replaceAll("\u00a0", " ");
  };
  return { root, find, part, says, heard, change, go: find<HTMLButtonElement>(".rover-map__go"), home: find<HTMLButtonElement>(".rover-map__home") };
}

test("rover map: compound statics", () => assert.equal(RoverMap.Root, RoverMapRoot));

test("rover map: rooms are chosen in the order they are pressed, and taken back", async () => {
  const { part, heard, says, go } = mount();
  assert.equal(says(), "Tap the rooms to clean");
  assert.ok(go.disabled);
  part("kitchen").click();
  await flush();
  part("hall").click();
  await flush();
  assert.equal(part("hall").querySelector(".rover-map__number")!.textContent, "2");
  assert.equal(part("hall").getAttribute("aria-label"), "Hall, number 2");
  assert.equal(says(), "2 rooms");
  assert.ok(!go.disabled);
  part("kitchen").click();
  await flush();
  assert.deepEqual(heard, ["v: kitchen", "v: kitchen hall", "v: hall"]);
  assert.equal(part("hall").querySelector(".rover-map__number")!.textContent, "1");
  assert.equal(part("kitchen").getAttribute("aria-pressed"), "false");
});

test("rover map: a robot that drives takes no rooms; done, the next choice begins from nothing", async () => {
  const { part, heard, change, says } = mount();
  change("v", { state: "run", order: ["hall"], part: "hall", left: 4.2 });
  await flush();
  assert.equal(says(), "Hall, 5 min left");
  part("kitchen").click();
  assert.deepEqual(heard, []);
  assert.equal(part("kitchen").getAttribute("aria-disabled"), "true");
  change("v", { state: "done", result: { area: 24, minutes: 14 } });
  await flush();
  assert.equal(says(), "Done: 24 m² in 14 min");
  part("kitchen").click();
  await flush();
  assert.deepEqual(heard, ["v: kitchen"]);
});

test("rover map: buttons for what can be done now, and words for what went wrong", async () => {
  const { change, heard, go, home, says, find } = mount();
  change("v", { order: ["hall"] });
  await flush();
  assert.ok(home.disabled);
  go.click();
  change("v", { state: "run", part: "hall" });
  await flush();
  assert.match(go.textContent!, /Pause/);
  go.click();
  change("v", { state: "caught", problem: "Caught on a cable" });
  await flush();
  assert.match(go.textContent!, /Go on/);
  assert.equal(says(), "Caught on a cable: Hall");
  assert.ok(find(".rover-map__line").hasAttribute("data-bad"));
  assert.equal(find("[role=status]").textContent, "Caught on a cable: Hall");
  home.click();
  change("v", { state: "back" });
  await flush();
  assert.ok(go.disabled && home.disabled);
  assert.equal(says(), "On its way back");
  assert.deepEqual(heard, ["start v", "pause v", "dock v"]);
});

test("rover map: the other robot has its own ground and its own words", async () => {
  const { find, part, says, heard, root } = mount();
  const mower = [...root.querySelectorAll<HTMLElement>(".rover-map__robots [role=radio]")].find((one) => /Mower/.test(one.textContent!))!;
  mower.click();
  await flush();
  assert.deepEqual(heard, ["look m"]);
  assert.equal(says(), "Tap the lawns to mow");
  assert.ok(part("hall").hasAttribute("data-away"));
  assert.ok(!part("front").hasAttribute("data-away"));
  part("front").click();
  await flush();
  assert.deepEqual(heard, ["look m", "m: front"]);
  assert.equal(says(), "1 lawn");
  assert.ok(find(".rover-map__go"));
});

test("rover map: pale while the robot has not answered, red when it does not", async () => {
  let fail!: () => void;
  const { change, go, says, part } = mount({ onStart: () => new Promise((_, reject) => (fail = () => reject(new Error("no")))) });
  change("v", { order: ["hall"] });
  await flush();
  go.click();
  await flush();
  assert.equal(go.dataset.state, "asked");
  fail();
  await flush();
  await flush();
  assert.equal(go.dataset.state, "unanswered");
  assert.equal(says(), "The robot did not answer");
  part("kitchen").click();
  await flush();
  assert.equal(says(), "2 rooms");
});

test("rover map: a robot that comes later has its name, its ground and its rooms; a new name is shown", async () => {
  const robots = signal<Robot[]>([VACUUM]);
  const { root, find } = mount(live(robots));
  const names = () => [...root.querySelectorAll(".rover-map__robots [role=radio]")].map((one) => one.textContent);
  assert.deepEqual([names(), !!find("[data-home-map-part=front]")], [[], false]);
  robots.set([VACUUM, MOWER]);
  await flush();
  assert.deepEqual(names(), ["Vacuum", "Mower"]);
  assert.ok(find("[data-home-map-part=front]").hasAttribute("data-away"));
  const hall = find("[data-home-map-part=hall]");
  robots.set([{ ...VACUUM, name: "Downstairs" }, MOWER]);
  await flush();
  assert.deepEqual(names(), ["Downstairs", "Mower"]);
  assert.equal(find("[data-home-map-part=hall]"), hall);
  robots.set([{ ...VACUUM, name: "Downstairs" }]);
  await flush();
  assert.deepEqual([names(), !!find("[data-home-map-part=front]")], [[], false]);
});
