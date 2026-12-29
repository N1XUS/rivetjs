// DOM-target suite: `Slider` (upstream slider tests ported). Keys = `keydown` on the thumb input (upstream user-event keyboard);
// pointer drags, the free drag + Motion1D snap-on-release and focus-visible via Tab run in Chromium (`tests-components/slider.test.ts`).
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();

const { render, flush } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { Slider, SliderRoot, SliderOutput, SliderTrack, SliderFill, SliderThumb, SliderSteps, SliderMarks, SliderMark, sliderVariants } =
  await import("../src/components/slider/index.ts");
const { Label } = await import("../src/components/label/index.ts");

const q = (root: ParentNode, sel: string) => root.querySelector(sel) as HTMLElement;
const qa = (root: ParentNode, sel: string) => [...root.querySelectorAll(sel)] as HTMLElement[];
const thumbs = (root: ParentNode) => qa(root, "input[type=range]") as HTMLInputElement[];
const key = async (el: HTMLElement, k: string) => {
  el.focus();
  el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  el.dispatchEvent(new KeyboardEvent("keyup", { key: k, bubbles: true, cancelable: true }));
  await flush();
};
/** Accessible name via `aria-labelledby` (the composed Label). */
const nameOf = (root: ParentNode, el: HTMLElement) =>
  (el.getAttribute("aria-labelledby") ?? "")
    .split(" ")
    .map((id) => root.querySelector(`[id="${id}"]`)?.textContent ?? "")
    .join(" ")
    .trim();

type Props = Record<string, unknown>;
const renderSlider = (props: Props = {}) =>
  render(() => (
    <Slider data-testid="slider" defaultValue={30} {...(props as {})}>
      <Label>Volume</Label>
      <Slider.Output />
      <Slider.Track>
        <Slider.Fill />
        <Slider.Thumb />
      </Slider.Track>
    </Slider>
  )).container as HTMLElement;

const renderRangeSlider = (props: Props = {}) =>
  render(() => (
    <Slider data-testid="slider" defaultValue={[100, 500]} maxValue={1000} minValue={0} step={50} {...(props as {})}>
      <Label>Price Range</Label>
      <Slider.Output />
      <Slider.Track>
        {({ state }) => (
          <>
            <Slider.Fill />
            {state.defaultValues.map((_, i) => (
              <Slider.Thumb index={i} />
            ))}
          </>
        )}
      </Slider.Track>
    </Slider>
  )).container as HTMLElement;

/* ------------------------------------------------------------------ index */

test("index: compound parts, named exports, variants", () => {
  assert.equal(Slider, SliderRoot);
  assert.equal(Slider.Root, SliderRoot);
  assert.equal(Slider.Output, SliderOutput);
  assert.equal(Slider.Track, SliderTrack);
  assert.equal(Slider.Fill, SliderFill);
  assert.equal(Slider.Thumb, SliderThumb);
  assert.equal(Slider.Steps, SliderSteps);
  assert.equal(Slider.Marks, SliderMarks);
  assert.equal(Slider.Mark, SliderMark);
  assert.equal(typeof sliderVariants, "function");
});

/* ------------------------------------------------------------------ upstream slider.test.tsx */

test("upstream: renders a slider thumb with accessible name from composed Label", () => {
  const root = renderSlider();
  const [thumb] = thumbs(root);
  assert.ok(thumb);
  assert.equal(nameOf(root, thumb!), "Volume");
});

test("upstream: exposes data-slots and BEM block", () => {
  const root = renderSlider();
  const slider = q(root, "[data-testid=slider]");
  assert.equal(slider.getAttribute("data-slot"), "slider");
  assert.ok(slider.className.includes("slider"));
  for (const s of ["slider-track", "slider-fill", "slider-thumb", "slider-output"]) assert.ok(q(root, `[data-slot="${s}"]`), s);
  const slots = sliderVariants({});
  assert.ok(q(root, "[data-slot=slider-track]").classList.contains(slots.track()));
  assert.ok(q(root, "[data-slot=slider-fill]").classList.contains(slots.fill()));
  assert.ok(q(root, "[data-slot=slider-thumb]").classList.contains(slots.thumb()));
  assert.ok(q(root, "[data-slot=slider-output]").classList.contains(slots.output()));
});

test("upstream: exposes default value via range input and output text", () => {
  const root = renderSlider({ defaultValue: 30 });
  assert.equal(thumbs(root)[0]!.value, "30");
  assert.equal(q(root, "[data-slot=slider-output]").textContent, "30");
});

test("upstream: calls onChange when value is incremented or decremented", async () => {
  const calls: unknown[] = [];
  const root = renderSlider({ defaultValue: 30, onChange: (v: unknown) => calls.push(v) });
  const thumb = thumbs(root)[0]!;
  await key(thumb, "ArrowRight");
  assert.equal(calls.at(-1), 31);
  assert.equal(thumb.value, "31");
  await key(thumb, "ArrowLeft");
  assert.equal(calls.at(-1), 30);
  assert.equal(thumb.value, "30");
});

test("upstream: supports Home / End keys to jump to min / max", async () => {
  const calls: unknown[] = [];
  const root = renderSlider({ defaultValue: 30, onChange: (v: unknown) => calls.push(v) });
  const thumb = thumbs(root)[0]!;
  await key(thumb, "End");
  assert.equal(calls.at(-1), 100);
  await key(thumb, "Home");
  assert.equal(calls.at(-1), 0);
});

test("upstream: calls onChangeEnd when the interaction completes", async () => {
  const ends: unknown[] = [];
  const root = renderSlider({ defaultValue: 30, onChangeEnd: (v: unknown) => ends.push(v) });
  await key(thumbs(root)[0]!, "ArrowRight");
  assert.deepEqual(ends, [31]);
});

test("upstream: supports controlled value (Rivet: a two-way signal; the output follows)", async () => {
  const value = signal(40);
  const root = render(() => (
    <Slider data-testid="slider" value={value}>
      <Label>Volume</Label>
      <Slider.Output />
      <Slider.Track>
        <Slider.Fill />
        <Slider.Thumb />
      </Slider.Track>
    </Slider>
  )).container as HTMLElement;
  const thumb = thumbs(root)[0]!;
  assert.equal(thumb.value, "40");
  value.set(60);
  await flush();
  assert.equal(thumb.value, "60");
  assert.equal(q(root, "[data-slot=slider-output]").textContent, "60");
  assert.equal(q(root, "[data-slot=slider-fill]").style.width, "60%");
  await key(thumb, "ArrowRight");
  assert.equal(value(), 61);
});

test("upstream: supports disabled state and blocks keyboard interaction", async () => {
  const calls: unknown[] = [];
  const root = renderSlider({ defaultValue: 30, isDisabled: true, onChange: (v: unknown) => calls.push(v) });
  assert.equal(q(root, "[data-slot=slider-track]").getAttribute("data-disabled"), "true");
  assert.equal(q(root, "[data-slot=slider-fill]").getAttribute("data-disabled"), "true");
  assert.equal(q(root, "[data-slot=slider]").getAttribute("data-disabled"), "true");
  await key(thumbs(root)[0]!, "ArrowRight");
  assert.deepEqual(calls, []);
});

test("upstream: supports vertical orientation via data-orientation", () => {
  const root = renderSlider({ orientation: "vertical" });
  assert.equal(q(root, "[data-testid=slider]").getAttribute("data-orientation"), "vertical");
  const fill = q(root, "[data-slot=slider-fill]");
  assert.equal(fill.style.bottom, "0%");
  assert.equal(fill.style.height, "30%");
});

test("default orientation is horizontal (upstream default prop)", () => {
  const root = renderSlider();
  assert.equal(q(root, "[data-testid=slider]").getAttribute("data-orientation"), "horizontal");
});

test("upstream range: renders two thumbs with independent values", () => {
  const root = renderRangeSlider();
  const [a, b] = thumbs(root);
  assert.equal(thumbs(root).length, 2);
  assert.equal(a!.value, "100");
  assert.equal(b!.value, "500");
});

test("upstream range: supports moving the focused thumb via arrow keys", async () => {
  const calls: unknown[] = [];
  const root = renderRangeSlider({ onChange: (v: unknown) => calls.push(v) });
  const [a, b] = thumbs(root);
  await key(a!, "ArrowRight");
  assert.deepEqual(calls.at(-1), [150, 500]);
  assert.equal(a!.value, "150");
  assert.equal(b!.value, "500");
  await key(b!, "ArrowLeft");
  assert.deepEqual(calls.at(-1), [150, 450]);
});

test("upstream range: exposes track fill-start and fill-end data attributes", () => {
  const root = renderRangeSlider();
  const track = q(root, "[data-slot=slider-track]");
  assert.notEqual(track.getAttribute("data-fill-start"), "true");
  assert.notEqual(track.getAttribute("data-fill-end"), "true");
});

/* ------------------------------------------------------------------ Rivet */

test("output: thumb labels joined with an en dash (upstream default children)", () => {
  const root = renderRangeSlider({ formatOptions: { style: "currency", currency: "USD", maximumFractionDigits: 0 } });
  assert.equal(q(root, "[data-slot=slider-output]").textContent, "$100 – $500");
});

test("output: function children get the render props; plain children replace the default", () => {
  const root = render(() => (
    <Slider defaultValue={[25, 75]}>
      <Slider.Output>{({ state }) => `${state.defaultValues.length} thumbs`}</Slider.Output>
      <Slider.Track>
        <Slider.Thumb index={0} aria-label="a" />
        <Slider.Thumb index={1} aria-label="b" />
      </Slider.Track>
    </Slider>
  )).container as HTMLElement;
  assert.equal(q(root, "[data-slot=slider-output]").textContent, "2 thumbs");
});

test("track fill-start / fill-end follow the value (single thumb)", async () => {
  const value = signal(0);
  const root = render(() => (
    <Slider value={value} aria-label="v">
      <Slider.Track>
        <Slider.Fill />
        <Slider.Thumb />
      </Slider.Track>
    </Slider>
  )).container as HTMLElement;
  const track = q(root, "[data-slot=slider-track]");
  assert.equal(track.getAttribute("data-fill-start"), null);
  assert.equal(track.getAttribute("data-fill-end"), null);
  value.set(40);
  await flush();
  assert.equal(track.getAttribute("data-fill-start"), "true");
  assert.equal(track.getAttribute("data-fill-end"), null);
  value.set(100);
  await flush();
  assert.equal(track.getAttribute("data-fill-end"), "true");
});

test("track fill-start / fill-end (range touching both ends)", () => {
  const root = renderRangeSlider({ defaultValue: [0, 1000] });
  const track = q(root, "[data-slot=slider-track]");
  assert.equal(track.getAttribute("data-fill-start"), "true");
  assert.equal(track.getAttribute("data-fill-end"), "true");
});

test("range fill spans the two thumbs", () => {
  const root = renderRangeSlider();
  const fill = q(root, "[data-slot=slider-fill]");
  assert.equal(fill.style.insetInlineStart, "10%");
  assert.equal(fill.style.width, "40%");
});

test("class merged with the slot class on every part; Marks slot", () => {
  const root = render(() => (
    <Slider class="w-full" defaultValue={40}>
      <Label class="font-medium">Brightness</Label>
      <Slider.Output class="text-xs" />
      <Slider.Track class="bg-default">
        <Slider.Fill class="bg-accent" />
        <Slider.Thumb class="bg-accent" />
      </Slider.Track>
      <Slider.Marks class="m" />
    </Slider>
  )).container as HTMLElement;
  const slots = sliderVariants({});
  assert.ok(q(root, "[data-slot=slider]").classList.contains("w-full"));
  assert.ok(q(root, "[data-slot=slider]").classList.contains(slots.base()));
  for (const [s, c] of [
    ["slider-output", "text-xs"],
    ["slider-track", "bg-default"],
    ["slider-fill", "bg-accent"],
    ["slider-thumb", "bg-accent"],
  ])
    assert.ok(q(root, `[data-slot=${s}]`).classList.contains(c!), s);
  const marks = q(root, "[data-slot=slider-marks]");
  assert.ok(marks.classList.contains(slots.marks()));
  assert.ok(marks.classList.contains("m"));
});

test("live class: root and thumb follow in place", async () => {
  const cls = signal("a");
  const root = render(() => (
    <Slider class={cls()} defaultValue={10} aria-label="v">
      <Slider.Track>
        <Slider.Thumb class={cls()} />
      </Slider.Track>
    </Slider>
  )).container as HTMLElement;
  const base = q(root, "[data-slot=slider]");
  const thumb = q(root, "[data-slot=slider-thumb]");
  assert.ok(base.classList.contains("a") && thumb.classList.contains("a"));
  cls.set("b");
  await flush();
  assert.equal(q(root, "[data-slot=slider]"), base);
  assert.ok(base.classList.contains("b") && !base.classList.contains("a"));
  assert.ok(base.classList.contains(sliderVariants({}).base()));
  assert.ok(thumb.classList.contains("b"));
});

test("render function on the root (upstream render-function demo)", () => {
  const root = render(() => (
    <Slider defaultValue={30} render={(props) => <div {...props} data-custom="foo" />}>
      <Label>Volume</Label>
      <Slider.Track>
        <Slider.Thumb />
      </Slider.Track>
    </Slider>
  )).container as HTMLElement;
  const el = q(root, "[data-custom=foo]");
  assert.equal(el.getAttribute("data-slot"), "slider");
  assert.ok(el.classList.contains(sliderVariants({}).base()));
});

test("parts outside a Slider carry no slot class (Marks)", () => {
  const root = render(() => <SliderMarks class="m" />).container as HTMLElement;
  const marks = q(root, "[data-slot=slider-marks]");
  assert.equal(marks.className, "m");
});

const { I18nProvider } = await import("@rivetjs/cdk/i18n-provider");

/* ------------------------------------------------------------------ steps / marks (upstream v3 branch slider tests) */

const stepsOf = (root: ParentNode) => qa(root, "[data-slot=slider-step]");
const marksOf = (root: ParentNode) => qa(root, "[data-slot=slider-mark]");
const filled = (els: HTMLElement[]) => els.map((el) => el.getAttribute("data-filled") === "true");

test("Steps: one decorative dot per step, positioned by value, filled up to the thumb", async () => {
  const root = render(() => (
    <Slider defaultValue={40} step={10} aria-label="v">
      <Slider.Track>
        <Slider.Fill />
        <Slider.Steps class="s" />
        <Slider.Thumb />
      </Slider.Track>
    </Slider>
  )).container as HTMLElement;
  const steps = q(root, "[data-slot=slider-steps]");
  assert.equal(steps.getAttribute("aria-hidden"), "true");
  assert.ok(steps.classList.contains(sliderVariants({}).steps()) && steps.classList.contains("s"));
  assert.equal(steps.getAttribute("data-orientation"), "horizontal");
  assert.equal(steps.getAttribute("data-direction"), "ltr");
  const dots = stepsOf(root);
  assert.equal(dots.length, 11);
  assert.deepEqual(
    dots.map((d) => d.getAttribute("data-value")),
    ["0", "10", "20", "30", "40", "50", "60", "70", "80", "90", "100"],
  );
  assert.equal(dots[3]!.style.left, "30%");
  assert.ok(dots[0]!.classList.contains(sliderVariants({}).step()));
  assert.deepEqual(filled(dots), [true, true, true, true, true, false, false, false, false, false, false]);
  await key(thumbs(root)[0]!, "ArrowRight");
  assert.deepEqual(filled(dots), [true, true, true, true, true, true, false, false, false, false, false]);
});

test("Steps: decimal steps without drift; no off-step endpoint; invalid / huge ranges render nothing", () => {
  const dec = render(() => (
    <Slider defaultValue={0.4} maxValue={1} step={0.1} aria-label="v">
      <Slider.Track>
        <Slider.Steps />
        <Slider.Thumb />
      </Slider.Track>
    </Slider>
  )).container as HTMLElement;
  assert.deepEqual(
    stepsOf(dec).map((d) => d.getAttribute("data-value")),
    ["0", "0.1", "0.2", "0.3", "0.4", "0.5", "0.6", "0.7", "0.8", "0.9", "1"],
  );
  const off = render(() => (
    <Slider defaultValue={0} maxValue={10} step={3} aria-label="v">
      <Slider.Track>
        <Slider.Steps />
        <Slider.Thumb />
      </Slider.Track>
    </Slider>
  )).container as HTMLElement;
  assert.deepEqual(
    stepsOf(off).map((d) => d.getAttribute("data-value")),
    ["0", "3", "6", "9"],
  );
  const huge = render(() => (
    <Slider defaultValue={0} maxValue={2000} aria-label="v">
      <Slider.Track>
        <Slider.Steps />
        <Slider.Thumb />
      </Slider.Track>
    </Slider>
  )).container as HTMLElement;
  assert.equal(q(huge, "[data-slot=slider-steps]"), null);
  const outside = render(() => <SliderSteps />).container as HTMLElement;
  assert.equal(q(outside, "[data-slot=slider-steps]"), null);
});

test("Marks: labels at their values, formatted without children, filled between the range thumbs", async () => {
  const root = render(() => (
    <Slider defaultValue={[0.2, 0.8]} maxValue={1} step={0.1} formatOptions={{ style: "percent" }}>
      <Label>Range</Label>
      <Slider.Track>
        <Slider.Fill />
        <Slider.Thumb index={0} />
        <Slider.Thumb index={1} />
      </Slider.Track>
      <Slider.Marks class="m">
        <Slider.Mark value={0} />
        <Slider.Mark value={0.5} class="mk" style={{ color: "red" }} />
        <Slider.Mark value={1}>Max</Slider.Mark>
        <Slider.Mark value={2} />
        <Slider.Mark value={Number.NaN} />
      </Slider.Marks>
    </Slider>
  )).container as HTMLElement;
  const marks = q(root, "[data-slot=slider-marks]");
  assert.ok(marks.classList.contains(sliderVariants({}).marks()) && marks.classList.contains("m"));
  assert.equal(marks.getAttribute("dir"), "ltr");
  const labels = marksOf(root);
  assert.deepEqual(
    labels.map((m) => m.textContent),
    ["0%", "50%", "Max"],
  );
  assert.equal(labels[1]!.style.left, "50%");
  assert.equal(labels[1]!.style.color, "red");
  assert.ok(labels[1]!.classList.contains("mk") && labels[1]!.classList.contains(sliderVariants({}).mark()));
  assert.deepEqual(filled(labels), [false, true, false]);
  await key(thumbs(root)[0]!, "Home");
  assert.deepEqual(filled(labels), [true, true, false]);
  // Marks are labels: the value and its snapping are unchanged.
  assert.equal(thumbs(root)[0]!.value, "0");
});

test("Marks / Steps: vertical positions from the bottom; RTL positions from the right; disabled", () => {
  const vertical = render(() => (
    <Slider defaultValue={40} orientation="vertical" step={50} isDisabled aria-label="v">
      <Slider.Track>
        <Slider.Steps />
        <Slider.Thumb />
      </Slider.Track>
      <Slider.Marks>
        <Slider.Mark value={50} />
      </Slider.Marks>
    </Slider>
  )).container as HTMLElement;
  assert.equal(stepsOf(vertical)[1]!.style.bottom, "50%");
  assert.equal(marksOf(vertical)[0]!.style.bottom, "50%");
  assert.equal(q(vertical, "[data-slot=slider-marks]").getAttribute("data-orientation"), "vertical");
  for (const el of [q(vertical, "[data-slot=slider-steps]"), stepsOf(vertical)[0]!, q(vertical, "[data-slot=slider-marks]"), marksOf(vertical)[0]!])
    assert.equal(el.getAttribute("data-disabled"), "true");
  const rtl = render(() => (
    <I18nProvider locale="ar-EG">
      <Slider defaultValue={40} step={50} aria-label="v">
        <Slider.Track>
          <Slider.Steps />
          <Slider.Thumb />
        </Slider.Track>
        <Slider.Marks>
          <Slider.Mark value={50}>Half</Slider.Mark>
        </Slider.Marks>
      </Slider>
    </I18nProvider>
  )).container as HTMLElement;
  assert.equal(q(rtl, "[data-slot=slider-steps]").getAttribute("data-direction"), "rtl");
  assert.equal(stepsOf(rtl)[1]!.style.right, "50%");
  assert.equal(marksOf(rtl)[0]!.style.right, "50%");
  assert.equal(q(rtl, "[data-slot=slider-marks]").getAttribute("dir"), "rtl");
});

test("Mark outside a Slider renders nothing", () => {
  const root = render(() => <SliderMark value={1} />).container as HTMLElement;
  assert.equal(q(root, "[data-slot=slider-mark]"), null);
});

test("range track: data-fill-end at max for every lower value (no float equality miss, e.g. 34 – 100)", () => {
  const misses: number[] = [];
  for (const low of [0, 7, 34, 57, 99]) {
    const { container, unmount } = render(() => (
      <Slider defaultValue={[low, 100]}>
        <Slider.Track>
          <Slider.Thumb index={0} aria-label="a" />
          <Slider.Thumb index={1} aria-label="b" />
        </Slider.Track>
      </Slider>
    ));
    if (q(container as HTMLElement, "[data-slot=slider-track]").getAttribute("data-fill-end") !== "true") misses.push(low);
    unmount();
  }
  assert.deepEqual(misses, []);
});

test("isAnimated / showBubble stay out of the DOM; a new value from outside is there at once", async () => {
  for (const props of [{}, { isAnimated: false }, { showBubble: false }]) {
    const value = signal(30);
    const root = renderSlider({ defaultValue: undefined, value, ...props });
    assert.equal(/animated|bubble/i.test(root.innerHTML), false);
    value.set(80);
    await flush();
    assert.equal(thumbs(root)[0]!.value, "80");
    assert.equal(q(root, "[data-slot=slider-thumb]").style.left, "80%");
    assert.equal(q(root, "[data-slot=slider-output]").textContent, "80");
  }
});

test("Steps / Marks: a slider that is disabled later greys them, in place", async () => {
  const isDisabled = signal(false);
  const root = render(() => (
    <Slider defaultValue={50} step={50} isDisabled={isDisabled()} aria-label="v">
      <Slider.Track>
        <Slider.Steps />
        <Slider.Thumb />
      </Slider.Track>
      <Slider.Marks>
        <Slider.Mark value={50} />
      </Slider.Marks>
    </Slider>
  )).container as HTMLElement;
  const parts = [q(root, "[data-slot=slider-steps]"), stepsOf(root)[1]!, q(root, "[data-slot=slider-marks]"), marksOf(root)[0]!];
  const states = () => parts.map((el) => el.getAttribute("data-disabled"));
  assert.deepEqual(states(), [null, null, null, null]);
  isDisabled.set(true);
  await flush();
  assert.deepEqual(states(), ["true", "true", "true", "true"]);
  assert.equal(stepsOf(root)[1], parts[1]);
});

test("Steps: filled between the two thumbs of a range, and again after a thumb moved", async () => {
  const value = signal([20, 60]);
  const root = render(() => (
    <Slider value={value} step={20}>
      <Slider.Track>
        <Slider.Steps />
        <Slider.Thumb index={0} aria-label="a" />
        <Slider.Thumb index={1} aria-label="b" />
      </Slider.Track>
    </Slider>
  )).container as HTMLElement;
  const dots = stepsOf(root);
  assert.deepEqual(filled(dots), [false, true, true, true, false, false]);
  value.set([40, 100]);
  await flush();
  assert.deepEqual(filled(dots), [false, false, true, true, true, true]);
});

test("Steps: ranges that make no sense draw nothing, tiny and negative ones keep exact values", () => {
  const valuesOf = (props: Props) => {
    const { container, unmount } = render(() => (
      <Slider aria-label="v" {...(props as {})}>
        <Slider.Track>
          <Slider.Steps />
        </Slider.Track>
      </Slider>
    ));
    const values = stepsOf(container as HTMLElement).map((dot) => dot.getAttribute("data-value"));
    unmount();
    return values;
  };
  assert.deepEqual(valuesOf({ defaultValue: 0, minValue: 10, maxValue: 0 }), []);
  assert.deepEqual(valuesOf({ defaultValue: 0, step: 0 }), []);
  assert.deepEqual(valuesOf({ defaultValue: 5, minValue: 5, maxValue: 5 }), ["5"]);
  assert.deepEqual(valuesOf({ defaultValue: -0.2, minValue: -0.3, maxValue: 0, step: 0.1 }), ["-0.3", "-0.2", "-0.1", "0"]);
  assert.deepEqual(valuesOf({ defaultValue: 0, maxValue: 3e-7, step: 1e-7 }), ["0", "1e-7", "2e-7", "3e-7"]);
});

test("shorthand: one thumb for each number of a list, also when a Signal or an accessor holds it", () => {
  for (const [props, count] of [
    [{ defaultValue: [10, 20, 30] }, 3],
    [{ value: signal([10, 20]) }, 2],
    [{ value: () => [10, 20] }, 2],
    [{ defaultValue: 10 }, 1],
    [{}, 1],
  ] as const) {
    const { container, unmount } = render(() => <Slider label="Range" {...(props as {})} />);
    assert.equal(thumbs(container as HTMLElement).length, count);
    unmount();
  }
});
