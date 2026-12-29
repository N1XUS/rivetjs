// DOM-target suite (happy-dom): `Waveform` (pointer, keyboard, hover time, controlled value, live states) and
// `VoiceVisualizer` (bars follow the voice, states blend, reduced motion, cleanup).
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
const g = globalThis as Record<string, unknown>;
let isStill = false;
g.matchMedia = () => ({
  get matches() {
    return isStill;
  },
  addEventListener() {},
});
g.IntersectionObserver = g.ResizeObserver = undefined;
const frames = new Map<number, (now: number) => void>();
let frameId = 0;
g.requestAnimationFrame = (fn: (now: number) => void) => (frames.set(++frameId, fn), frameId);
g.cancelAnimationFrame = (id: number) => frames.delete(id);
let now = 0;
const run = (count = 1) => {
  for (let i = 0; i < count; i++) {
    now += 17;
    const due = [...frames.values()];
    frames.clear();
    for (const fn of due) fn(now);
  }
};
Object.defineProperty((window as unknown as { HTMLElement: { prototype: object } }).HTMLElement.prototype, "clientWidth", { configurable: true, value: 100 });
Object.defineProperty((window as unknown as { HTMLElement: { prototype: object } }).HTMLElement.prototype, "clientHeight", { configurable: true, value: 32 });

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { Waveform } = await import("../src/components/waveform/index.ts");
const { VoiceVisualizer } = await import("../src/components/voice-visualizer/index.ts");
type VoiceState = import("../src/components/voice-visualizer/index.ts").VoiceVisualizerState;
const W = window as unknown as { PointerEvent: typeof PointerEvent; KeyboardEvent: typeof KeyboardEvent };

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  isStill = false;
});
const show = (view: () => unknown) => {
  const { container, unmount } = render(view as never);
  cleanups.push(unmount);
  return container;
};
const flush = () => new Promise((resolve) => setTimeout(resolve, 10));
const heights = (root: ParentNode) =>
  [...root.querySelectorAll<HTMLElement>("[class*=__bar][style]")].map((bar) => parseFloat(bar.style.getPropertyValue("--bar")));

const track = (container: ParentNode) => {
  const element = container.querySelector<HTMLElement>("[data-slot=waveform]")!;
  element.getBoundingClientRect = () => ({ left: 0, width: 200, top: 0, height: 32 }) as DOMRect;
  element.setPointerCapture = () => {};
  const pointer = (type: string, clientX: number, pointerType = "mouse") =>
    element.dispatchEvent(new W.PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType, button: 0, clientX }));
  return { element, pointer, input: element.querySelector("input")!, tip: element.querySelector("[data-slot=waveform-tip]")! };
};

test("spacing: tight takes more, thinner bars; barCount still wins", () => {
  const bars = (container: ParentNode) => container.querySelectorAll(".waveform__bar").length;
  const tight = show(() => <Waveform spacing="tight" duration={60} />);
  assert.equal(bars(tight), 96);
  assert.ok(tight.querySelector(".waveform--tight"));
  assert.equal(tight.querySelector<HTMLElement>("[data-slot=waveform-bars]")!.dataset.density, "96-tight");
  assert.equal(bars(show(() => <Waveform spacing="tight" barCount={48} duration={60} />)), 48);
  assert.equal(bars(show(() => <Waveform duration={60} />)), 64);
  assert.equal(bars(show(() => <Waveform variant="live" spacing="tight" />)), 72);
  assert.ok(show(() => <VoiceVisualizer spacing="tight" />).querySelector(".voice-visualizer--tight"));
});

test("hover shows the time; press, drag and release seek", async () => {
  const changes: number[] = [];
  const ends: number[] = [];
  const { element, pointer, input, tip } = track(
    show(() => <Waveform duration={60} onChange={(time) => changes.push(time)} onChangeEnd={(time) => ends.push(time)} />),
  );
  pointer("pointermove", 100);
  assert.equal(tip.textContent, "0:30");
  assert.equal(element.hasAttribute("data-hovering"), true);
  assert.deepEqual(changes, []);
  pointer("pointerdown", 100);
  assert.equal(document.activeElement === input, true, "focus");
  pointer("pointermove", 150);
  pointer("pointerup", 150);
  assert.deepEqual(changes, [30, 45]);
  assert.deepEqual(ends, [45]);
  assert.equal(element.style.getPropertyValue("--waveform-progress"), "0.7500");
  assert.equal(input.getAttribute("aria-valuetext"), "0:45 of 1:00");
  assert.equal(element.style.getPropertyValue("--scrub-hover"), "0.7500", "a new position keeps the pointer's own");
});

test("a touch that turns into scrolling puts the position back", () => {
  const { element, pointer } = track(show(() => <Waveform duration={60} defaultValue={6} />));
  pointer("pointerdown", 150, "touch");
  assert.equal(element.style.getPropertyValue("--waveform-progress"), "0.7500");
  pointer("pointercancel", 150, "touch");
  assert.equal(element.style.getPropertyValue("--waveform-progress"), "0.1000");
  assert.equal(element.hasAttribute("data-hovering"), false);
});

test("controlled value and disabled", async () => {
  const time = signal(10);
  const off = signal(false);
  const asked: number[] = [];
  const { element, input } = track(show(() => <Waveform duration={100} value={time()} onChange={(value) => asked.push(value)} isDisabled={off()} />));
  const key = (name: string) => input.dispatchEvent(new W.KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
  key("ArrowRight");
  assert.deepEqual(asked, [15]);
  assert.equal(input.value, "10");
  time.set(15);
  await flush();
  assert.equal(input.value, "15");
  off.set(true);
  await flush();
  assert.equal(element.dataset.disabled, "true");
  assert.equal(input.disabled, true);
});

test("live bars show the last seconds, newest first, and rest when idle", async () => {
  const state = signal<"idle" | "listening">("listening");
  let level = 1;
  const container = show(() => <Waveform variant="live" state={state()} voice={() => ({ level, bands: [level, level, level, level, level] })} barCount={20} />);
  await flush();
  const root = container.querySelector("[data-slot=waveform]")!;
  assert.equal(root.getAttribute("aria-label"), "Listening");
  run(60);
  level = 0;
  run(20);
  const now = heights(root);
  assert.ok(now[0]! < 0.2, `newest is quiet: ${now[0]}`);
  assert.ok(now[8]! > 0.8, `a second ago was loud: ${now[8]}`);
  state.set("idle");
  await flush();
  run(1);
  assert.ok(heights(root)[8]! > 0.7, "the change blends");
  run(200);
  assert.ok(heights(root).every((height) => Math.abs(height - 0.14) < 0.01));
  assert.equal(frames.size, 0, "nothing runs while idle");
});

test("voice-visualizer: follows the voice, says the state, stops when it leaves", async () => {
  const state = signal<VoiceState>("idle");
  const container = show(() => <VoiceVisualizer state={state()} voice={() => ({ level: 0.8, bands: [1, 0.5, 0, 0, 0] })} />);
  await flush();
  const root = container.querySelector("[data-slot=voice-visualizer]")!;
  const status = root.querySelector("[role=status]")!;
  assert.equal(status.textContent, "Idle");
  run(5);
  assert.equal(frames.size, 0);
  state.set("speaking");
  await flush();
  assert.equal(status.textContent, "Speaking");
  run(120);
  const [low, , middle] = heights(root);
  assert.ok(middle! > 0.95 && low! < 0.2, `low sounds in the middle: ${heights(root)}`);
  assert.equal(frames.size, 1);
  cleanups.splice(0).forEach((cleanup) => cleanup());
  assert.equal(frames.size, 0);
});

test("reduced motion: one still picture for each state", async () => {
  isStill = true;
  const state = signal<VoiceState>("connecting");
  const container = show(() => <VoiceVisualizer state={state()} />);
  await flush();
  run(2);
  assert.equal(frames.size, 0);
  assert.deepEqual(heights(container), [0.16, 0.33, 0.5, 0.33, 0.16]);
  state.set("speaking");
  await flush();
  run(2);
  assert.equal(heights(container)[2], 0.9);
  assert.equal(frames.size, 0);
});

test("own tip: a function of the time, null for none; a marker on the track takes its own press", async () => {
  const pressed: string[] = [];
  const picked: number[] = [];
  const dispose = render(() => (
    <Waveform duration={100} barCount={4} tip={(time) => <b>{time() < 50 ? "Intro" : "Questions"}</b>} onChange={(time) => picked.push(time)}>
      <Waveform.Bars />
      <button type="button" id="mark" onClick={() => pressed.push("mark")}>
        Questions
      </button>
    </Waveform>
  )) as never as { unmount(): void };
  const track = document.querySelector<HTMLElement>("[data-slot=waveform]")!;
  track.getBoundingClientRect = () => ({ left: 0, width: 100, top: 0, height: 32 }) as DOMRect;
  const tip = document.querySelector<HTMLElement>("[data-slot=waveform-tip]")!;
  assert.equal(tip.textContent, "Intro");
  track.dispatchEvent(new W.PointerEvent("pointermove", { bubbles: true, pointerId: 1, pointerType: "mouse", clientX: 80 }));
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(tip.textContent, "Questions");
  const mark = document.getElementById("mark")!;
  for (const pointerType of ["mouse", "touch"]) {
    mark.dispatchEvent(new W.PointerEvent("pointerdown", { bubbles: true, pointerId: 2, pointerType, button: 0, clientX: 20 }));
    mark.click();
  }
  assert.deepEqual(pressed, ["mark", "mark"]);
  assert.deepEqual(picked, []);
  dispose.unmount();

  const none = render(() => <Waveform duration={100} barCount={4} tip={null} />) as never as { unmount(): void };
  assert.equal(document.querySelector<HTMLElement>("[data-slot=waveform-tip]")!.hidden, true);
  none.unmount();
});
