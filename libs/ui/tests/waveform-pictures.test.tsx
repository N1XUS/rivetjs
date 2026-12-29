// What a Waveform draws before anybody touches it: how many bars, how high they are, and where the position is held.
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
const g = globalThis as Record<string, unknown>;
g.matchMedia = () => ({ matches: true, addEventListener() {} });
g.IntersectionObserver = g.ResizeObserver = undefined;

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { voiceBarAt } = await import("@rivetjs/cdk/voice");
const { Waveform } = await import("../src/components/waveform/index.ts");
const W = window as unknown as { KeyboardEvent: typeof KeyboardEvent };

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});
const show = (view: () => unknown) => {
  const { container, unmount } = render(view as never);
  cleanups.push(unmount);
  const part = (slot: string) => container.querySelector<HTMLElement>(`[data-slot=${slot}]`)!;
  const bars = () => [...container.querySelectorAll<HTMLElement>(".waveform__bar")].map((bar) => bar.style.getPropertyValue("--bar"));
  return { root: part("waveform"), box: part("waveform-bars"), input: container.querySelector("input")!, bars };
};

test("a recording thins its bars out in steps and has at most 96 of them, a live voice has as many as asked", () => {
  const steps = [10, 24, 25, 40, 64, 65, 200].map((count) => {
    const { bars, box } = show(() => <Waveform barCount={count} duration={60} />);
    return `${bars().length} ${box.dataset.density}`;
  });
  assert.deepEqual(steps, ["10 24", "24 24", "25 32", "40 48", "64 64", "65 96", "96 96"]);
  assert.equal(show(() => <Waveform barCount={120} variant="live" />).bars().length, 120);
  assert.equal(show(() => <Waveform barCount={0} variant="live" />).bars().length, 1);
});

test("without peaks the bars are low, while a file is read they are flat", () => {
  const none = show(() => <Waveform barCount={3} />);
  assert.deepEqual([none.bars(), none.box.dataset.reading], [["0.3", "0.3", "0.3"], undefined]);
  const file = show(() => <Waveform barCount={3} src="/voice.mp3" />);
  assert.deepEqual([file.bars(), file.box.dataset.reading], [["0", "0", "0"], "true"]);
  const given = show(() => <Waveform barCount={2} peaks={[1, 1]} src="/voice.mp3" />);
  assert.equal(given.box.dataset.reading, undefined);
  assert.equal(given.bars()[0], given.bars()[1]);
  assert.ok(Number(given.bars()[0]) > 0.5);
});

test("the first picture of a voice: a history starts empty, a few bars start with the tone", () => {
  const first = (count: number, state: "idle" | "listening" | "processing") => {
    const { bars, box, root } = show(() => <Waveform barCount={count} state={state} variant="live" />);
    return { name: root.getAttribute("aria-label"), layout: box.dataset.layout, bars: bars() };
  };
  const of = (count: number, state: "idle" | "listening" | "thinking") => Array.from({ length: count }, (_, i) => String(voiceBarAt(state, i, count).height));
  assert.deepEqual(first(12, "listening"), { name: "Listening", layout: "history", bars: of(12, "idle") });
  assert.deepEqual(first(5, "listening"), { name: "Listening", layout: "tone", bars: of(5, "listening") });
  assert.deepEqual(first(12, "processing"), { name: "Processing", layout: "history", bars: of(12, "thinking") });
});

test("a signal holds the position: keys write it, and both callbacks hear it", async () => {
  const time = signal(30);
  const seen: string[] = [];
  const { input, root } = show(() => (
    <Waveform duration={60} value={time} onChange={(value) => seen.push(`change ${value}`)} onChangeEnd={(value) => seen.push(`end ${value}`)} />
  ));
  assert.equal(root.style.getPropertyValue("--waveform-progress"), "0.5000");
  assert.equal(input.getAttribute("aria-valuetext"), "0:30 of 1:00");
  input.dispatchEvent(new W.KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true }));
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(time(), 60);
  assert.equal(root.style.getPropertyValue("--waveform-progress"), "1.0000");
  assert.equal(seen.at(-1), "end 60");
  assert.ok(seen.includes("change 60"));
});
