// DOM-target suite (happy-dom): a `Tour` that is changed in the middle: by the app, by a target that goes away, by closing and opening
// again at once.
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { Tour } = await import("../src/components/tour/index.ts");

Object.assign(window, {
  matchMedia: (query: string) => ({ matches: query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {} }),
});
globalThis.matchMedia = (window as unknown as { matchMedia: typeof matchMedia }).matchMedia;
Element.prototype.getBoundingClientRect = function (this: Element) {
  return { left: 10, top: 10, width: 80, height: 40, right: 90, bottom: 50, x: 10, y: 10, toJSON() {} } as DOMRect;
};

const wait = (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms));
const part = (name: string) => document.querySelector<HTMLElement>(`[data-slot=tour-${name}]`);
const title = () => part("title")?.textContent;
let undo = () => {};
afterEach(() => undo());

const STEPS = ["One", "Two", "Three"].map((name) => ({ target: `#${name}`, title: () => name }));
const mount = (first?: number) => {
  const isOpen = signal(false);
  const step = signal(first ?? 0);
  const log: string[] = [];
  const r = render(() => (
    <main>
      <button id="opener" />
      <b id="One" />
      <b id="Two" />
      <b id="Three" />
      <Tour
        steps={STEPS}
        isOpen={isOpen}
        step={first === undefined ? undefined : step}
        onStepChange={(at) => log.push(`step ${at}`)}
        onOpenChange={(open) => log.push(`open ${open}`)}
        onEnd={(reason) => log.push(reason)}
      />
    </main>
  ));
  undo = () => r.unmount();
  const opener = document.querySelector<HTMLElement>("#opener")!;
  opener.focus();
  return { isOpen, step, log, opener };
};
const press = (key: string) => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

test("the app picks another step while the tour runs: it is shown and not told back", async () => {
  const { isOpen, step, log } = mount(1);
  isOpen.set(true);
  await wait();
  assert.equal(title(), "Two");
  step.set(2);
  await wait();
  assert.equal(title(), "Three");
  assert.deepEqual(log, []);
  press("ArrowLeft");
  await wait();
  assert.deepEqual([title(), step(), log], ["Two", 1, ["step 1"]]);
});

test("a target that goes away in the middle is passed over, in both directions and in the count", async () => {
  const { isOpen, log } = mount();
  isOpen.set(true);
  await wait();
  assert.equal(document.querySelectorAll("[data-slot=tour-dots] i").length, 3);
  document.querySelector("#Two")!.remove();
  part("next")!.click();
  await wait();
  assert.deepEqual([title(), document.querySelectorAll("[data-slot=tour-dots] i").length], ["Three", 2]);
  press("ArrowLeft");
  await wait();
  assert.equal(title(), "One");
  press("ArrowLeft");
  await wait();
  assert.deepEqual([title(), log], ["One", ["step 2", "step 0"]]);
});

test("ended once, the focus goes back, and it is told in one order", async () => {
  const { isOpen, log, opener } = mount();
  isOpen.set(true);
  await wait();
  assert.equal(part("note")!.contains(document.activeElement), true);
  press("Escape");
  assert.deepEqual([isOpen(), document.activeElement === opener], [false, true]);
  press("Escape");
  await wait();
  assert.deepEqual([log, part("note")], [["open false", "closed"], null]);
  isOpen.set(true);
  await wait();
  for (let i = 0; i < 3; i++) {
    part("next")!.click();
    await wait();
  }
  assert.deepEqual(log.slice(2), ["step 1", "step 2", "open false", "done"]);
});

test("closed and opened again at once by the app: it runs, from the first step", async () => {
  const { isOpen, log } = mount();
  isOpen.set(true);
  await wait();
  part("next")!.click();
  await wait();
  assert.equal(title(), "Two");
  isOpen.set(false);
  isOpen.set(true);
  await wait(120);
  assert.deepEqual([title(), isOpen(), document.querySelectorAll("[data-slot=tour-note]").length], ["One", true, 1]);
  part("next")!.click();
  await wait();
  assert.deepEqual([title(), log], ["Two", ["step 1", "step 1"]]);
});

test("nothing on the page to light up: it ends at once and says so", async () => {
  const { isOpen, log } = mount();
  for (const id of ["One", "Two", "Three"]) document.querySelector(`#${id}`)!.remove();
  isOpen.set(true);
  await wait();
  assert.deepEqual([isOpen(), log, part("note")], [false, ["open false", "done"], null]);
});
