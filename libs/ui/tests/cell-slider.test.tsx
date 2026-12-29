// DOM-target suite: `CellSlider` (Rivet addition; feature set inspired by HeroUI Pro's public docs, independent implementation)
// on happy-dom: compound statics + variants, the range input drives a two-way value signal + onChange and the output, a signal
// write moves the fill, live variant. Pointer drag / keyboard / snap run in Chromium (tests-components `pro-forms.test.ts`).
import { test } from "vitest";
import assert from "node:assert/strict";
import { installDom } from "./install-dom.ts";

const page = installDom();
// Arrow keys ask which way the page is written.
(globalThis as Record<string, unknown>).getComputedStyle ??= (page as unknown as Record<string, unknown>).getComputedStyle;
// The spring of a dragged cell stops with it.
globalThis.requestAnimationFrame ??= (run) => setTimeout(() => run(performance.now()), 16) as unknown as number;
globalThis.cancelAnimationFrame ??= (id) => clearTimeout(id);

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const mod = await import("../src/components/cell-slider/index.ts");
const { CellSlider, CellSliderRoot, CellSliderLabel, CellSliderOutput, CellSliderTrack, CellSliderFill, CellSliderThumb, cellSliderVariants } = mod;

const flush = () => new Promise((r) => setTimeout(r, 0));

test("cell-slider: compound statics + variants", () => {
  assert.equal(CellSlider, CellSliderRoot);
  assert.equal(CellSlider.Root, CellSliderRoot);
  assert.equal(CellSlider.Label, CellSliderLabel);
  assert.equal(CellSlider.Output, CellSliderOutput);
  assert.equal(CellSlider.Track, CellSliderTrack);
  assert.equal(CellSlider.Fill, CellSliderFill);
  assert.equal(CellSlider.Thumb, CellSliderThumb);
  assert.equal(cellSliderVariants().base(), "cell-slider cell-slider--default");
  assert.equal(cellSliderVariants({ variant: "secondary" }).base(), "cell-slider cell-slider--secondary");
});

test("cell-slider: input change updates the signal + output; a signal write moves the fill", async () => {
  const value = signal(20);
  const calls: number[] = [];
  const r = render(() => (
    <CellSlider value={value} onChange={(v: number) => calls.push(v)}>
      <CellSlider.Track>
        <CellSlider.Fill />
        <CellSlider.Thumb />
      </CellSlider.Track>
      <CellSlider.Label>Brightness</CellSlider.Label>
      <CellSlider.Output />
    </CellSlider>
  ));
  const input = r.container.querySelector<HTMLInputElement>("input[type=range]")!;
  const output = r.container.querySelector("output")!;
  const fill = r.container.querySelector<HTMLElement>("[data-slot=cell-slider-fill]")!;
  assert.equal(output.textContent, "20");
  input.value = "65";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await flush();
  assert.equal(value(), 65);
  assert.deepEqual(calls, [65]);
  assert.equal(output.textContent, "65");
  value.set(80);
  await flush();
  assert.match(fill.getAttribute("style") ?? "", /width: 80%/);
  r.unmount();
});

test("cell-slider: live variant restyles in place", async () => {
  const variant = signal<"default" | "secondary">("default");
  const r = render(() => (
    <CellSlider aria-label="V" defaultValue={1} variant={variant()}>
      <CellSlider.Track>
        <CellSlider.Thumb />
      </CellSlider.Track>
    </CellSlider>
  ));
  const root = r.container.querySelector("[data-slot=cell-slider]")!;
  assert.match(root.className, /--default/);
  variant.set("secondary");
  await flush();
  assert.match(root.className, /--secondary/);
  r.unmount();
});

test("cell-slider: shorthand — label names the input, input drives the Signal + output", async () => {
  const value = signal(20);
  const r = render(() => <CellSlider value={value} label="Brightness" />);
  const input = r.container.querySelector<HTMLInputElement>("input[type=range]")!;
  const label = r.container.querySelector("[data-slot=cell-slider-label]")!;
  assert.equal(label.textContent, "Brightness");
  assert.ok((input.getAttribute("aria-labelledby") ?? "").includes(label.id));
  input.value = "65";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await flush();
  assert.equal(value(), 65);
  assert.equal(r.container.querySelector("output")!.textContent, "65");
  r.unmount();
});

const output = (container: ParentNode) => container.querySelector("output")!.textContent;
const face = (container: ParentNode) => container.querySelector("[data-slot=cell-slider]")!.getAttribute("data-face");
const level = (container: ParentNode, name: string) =>
  container.querySelector<HTMLElement>("[data-slot=cell-slider-track]")!.style.getPropertyValue(`--cell-slider-${name}`);
const key = (container: ParentNode, name: string, more: object = {}) =>
  container.querySelector("input[type=range]")!.dispatchEvent(Object.assign(new Event("keydown", { bubbles: true, cancelable: true }), { key: name, ...more }));

test("cell-slider: tap=toggle — Enter turns it off and back to what it was, arrows go by keyStep, words by valueLabel", async () => {
  const value = signal(40);
  const ends: number[] = [];
  const r = render(() => (
    <CellSlider tap="toggle" label="Fan" keyStep={10} value={value} valueLabel={(v) => (v ? `${v}%` : "Off")} onChangeEnd={(v: number) => ends.push(v)} />
  ));
  assert.equal(output(r.container), "40%");
  assert.equal(r.container.querySelector("input")!.getAttribute("aria-valuetext"), "40%");
  key(r.container, "Enter");
  await flush();
  assert.equal(value(), 0);
  assert.equal(r.container.querySelector("input")!.getAttribute("aria-valuetext"), "Off");
  key(r.container, " ");
  await flush();
  assert.equal(value(), 40);
  value.set(43);
  await flush();
  key(r.container, "ArrowRight");
  await flush();
  assert.equal(value(), 50);
  assert.deepEqual(ends, [0, 40, 50]);
  r.unmount();
});

test("cell-slider: tap=toggle — Shift with an arrow goes by as many key steps as a page key", async () => {
  const value = signal(20);
  const r = render(() => <CellSlider tap="toggle" label="Fan" keyStep={5} value={value} />);
  for (const [name, end] of [
    ["ArrowUp", 30],
    ["ArrowRight", 40],
    ["ArrowDown", 30],
  ] as const) {
    key(r.container, name, { shiftKey: true });
    await flush();
    assert.equal(value(), end);
  }
  r.unmount();
});

test("cell-slider: tap=toggle — next to nothing is not where it comes back to", async () => {
  const value = signal(3);
  const r = render(() => <CellSlider tap="toggle" label="Fan" onValue={30} value={value} />);
  key(r.container, "Enter");
  key(r.container, "Enter");
  await flush();
  assert.equal(value(), 30);
  r.unmount();
});

test("cell-slider: a device — stands on what was asked, is full up to what is true, never writes what is true", async () => {
  const truth = signal(20);
  const asked = signal<number | undefined>(undefined);
  const isLost = signal(false);
  const calls: number[] = [];
  let retries = 0;
  const r = render(() => (
    <CellSlider
      tap="toggle"
      label="Lamp"
      value={() => truth()}
      asked={() => asked()}
      isUnanswered={() => isLost()}
      onChange={(v: number) => calls.push(v)}
      onRetry={() => retries++}
    />
  ));
  assert.equal(face(r.container), "ok");
  key(r.container, "End");
  key(r.container, "Enter");
  await flush();
  assert.deepEqual([truth(), calls.at(-1)], [20, 0]);
  asked.set(80);
  await flush();
  assert.deepEqual([face(r.container), level(r.container, "level"), level(r.container, "true")], ["asked", "0.8000", "0.2000"]);
  asked.set(undefined);
  isLost.set(true);
  await flush();
  assert.deepEqual([face(r.container), level(r.container, "level")], ["unanswered", "0.2000"]);
  const before = calls.length;
  key(r.container, "Enter");
  assert.deepEqual([retries, calls.length], [1, before]);
  r.unmount();
});

test("cell-slider: a disabled cell does nothing", async () => {
  const value = signal(40);
  const r = render(() => <CellSlider tap="toggle" isDisabled label="Fan" keyStep={10} value={value} />);
  key(r.container, "Enter");
  key(r.container, "ArrowRight");
  await flush();
  assert.equal(value(), 40);
  r.unmount();
});

test("cell-slider: tap=toggle — between two steps the fill is where the pill is, under the finger", async () => {
  const value = signal(20);
  const r = render(() => <CellSlider tap="toggle" label="Fan" step={20} asked={undefined} value={value} />);
  const track = r.container.querySelector<HTMLElement>("[data-slot=cell-slider-track]")!;
  Object.defineProperty(track, "offsetWidth", { value: 100 });
  const point = (type: string, x: number, target: EventTarget = track) =>
    target.dispatchEvent(
      new (page as unknown as { PointerEvent: typeof PointerEvent }).PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        button: 0,
        buttons: type === "pointerup" ? 0 : 1,
        clientX: x,
        clientY: 10,
        isPrimary: true,
        pointerId: 1,
        pointerType: "mouse",
      }),
    );
  point("pointerdown", 20);
  for (const x of [26, 30, 34, 47]) point("pointermove", x);
  await flush();
  assert.equal(track.dataset.dragging, "true");
  const [at, full] = [level(r.container, "level"), level(r.container, "true")];
  assert.equal(full, at);
  assert.notEqual(Number(at) % 0.2, 0, `${at} is on a step: this proves nothing`);
  point("pointerup", 47);
  await flush();
  assert.equal(level(r.container, "level"), level(r.container, "true"));
  assert.equal(value() % 20, 0);
  // happy-dom reports an animation that is cancelled as an error: let it come to rest.
  await new Promise((resolve) => setTimeout(resolve, 900));
  r.unmount();
});

const press = (container: ParentNode, name: string, more: Record<string, unknown> = {}) => {
  const event = Object.assign(new Event("keydown", { bubbles: true, cancelable: true }), { key: name, ...more });
  container.querySelector("input[type=range]")!.dispatchEvent(event);
  return event;
};

test("cell-slider: tap=toggle — a held Enter counts once, with Ctrl it is not ours, all four arrows go by keyStep", async () => {
  const value = signal(43);
  const r = render(() => <CellSlider tap="toggle" label="Fan" keyStep={10} value={value} />);
  assert.equal(press(r.container, "Enter", { ctrlKey: true }).defaultPrevented, false);
  assert.equal(value(), 43);
  for (const [name, next] of [
    ["ArrowUp", 50],
    ["ArrowDown", 40],
    ["ArrowRight", 50],
    ["ArrowLeft", 40],
  ] as const) {
    assert.equal(press(r.container, name).defaultPrevented, true);
    await flush();
    assert.equal(value(), next, name);
  }
  press(r.container, "Enter");
  assert.equal(press(r.container, "Enter", { repeat: true }).defaultPrevented, true);
  await flush();
  assert.equal(value(), 0);
  r.unmount();
});

test("cell-slider: tap=toggle — Home and End go to the ends, off by a key keeps nothing to come back to", async () => {
  const value = signal(40);
  const r = render(() => <CellSlider tap="toggle" label="Fan" step={5} value={value} />);
  for (const [name, next] of [
    ["End", 100],
    ["Home", 0],
  ] as const) {
    press(r.container, name);
    await flush();
    assert.equal(value(), next, name);
  }
  press(r.container, "Enter");
  await flush();
  assert.equal(value(), 100);
  r.unmount();
});

test("cell-slider: tap=toggle — disabled and enabled again, keys and taps follow at once", async () => {
  const value = signal(40);
  const isDisabled = signal(false);
  const r = render(() => <CellSlider tap="toggle" isDisabled={isDisabled()} label="Fan" keyStep={10} value={value} />);
  press(r.container, "ArrowUp");
  isDisabled.set(true);
  await flush();
  press(r.container, "ArrowUp");
  press(r.container, "Enter");
  await flush();
  assert.equal(value(), 50);
  isDisabled.set(false);
  await flush();
  press(r.container, "Enter");
  await flush();
  assert.equal(value(), 0);
  r.unmount();
});

test("cell-slider: a device without a value of the app stands on what it was moved to", async () => {
  const calls: number[] = [];
  const r = render(() => <CellSlider label="Lamp" defaultValue={30} asked={undefined} onChange={(v: number) => calls.push(v)} />);
  assert.deepEqual([output(r.container), face(r.container), level(r.container, "level")], ["30", "ok", "0.3000"]);
  press(r.container, "End");
  await flush();
  assert.deepEqual([output(r.container), level(r.container, "true"), calls], ["100", "1.0000", [100]]);
  r.unmount();
});
