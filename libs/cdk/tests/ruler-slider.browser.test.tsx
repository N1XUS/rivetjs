// `@rivetjs/cdk/ruler-slider` in Chromium: always on a mark, glide and catch, ends, keys, values from outside, long rulers, digits.
import { afterEach, describe, expect, it } from "vitest";
import { attachRulerSlider, rulerIndex, rulerSpan, rulerSteps, rulerValue, type RulerSliderOptions } from "../ruler-slider/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
});

const CSS = `[data-ruler-slider]{width:300px;--gap:20px;--ruler-line:2px}[data-ruler-value]{display:flex;justify-content:center;font:600 40px/1.1 sans-serif;font-variant-numeric:tabular-nums;font-kerning:none}
[data-ruler-number]{position:relative;display:inline-block}[data-ruler-scale]{position:relative;height:60px;overflow:hidden}[data-ruler-tape]{position:absolute;inset-inline-start:50%;top:0;width:0}
[data-ruler-minor],[data-ruler-major]{position:absolute;height:20px;inset-inline-start:calc(var(--from)*var(--gap) - 1px);width:calc(var(--marks)*var(--gap) + 2px)}
[data-ruler-label]{position:absolute;inset-inline-start:calc(var(--at)*var(--gap));width:0}[hidden]{display:none}`;

function mount(options: Partial<RulerSliderOptions> & { value?: number } = {}, dir = "ltr") {
  const range = { min: options.min ?? 0, max: options.max ?? 100, step: options.step ?? 1 };
  const base = rulerIndex(options.value ?? range.min, range);
  const span = rulerSpan(base - 10, base + 10, 5, range);
  host = document.createElement("div");
  host.dir = dir;
  host.innerHTML = `<style>${CSS}</style><form><div data-ruler-slider><div data-ruler-value><span data-ruler-number>${rulerValue(base, range)}</span><small>kg</small></div>
<div data-ruler-scale><div data-ruler-tape data-base="${base}"><div data-ruler-minor data-from="${span.from}" data-to="${span.to}" style="--from:${span.from - base};--marks:${span.to - span.from}"></div>
<div data-ruler-major data-from="0" data-to="0"></div><span data-ruler-label class="mark"></span></div></div>
<input data-ruler-input type="range" name="weight" min="${range.min}" max="${range.max}" step="${range.step}" value="${rulerValue(base, range)}"></div></form>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-ruler-slider]")!;
  const seen: number[] = [];
  const ends: number[] = [];
  const settings: RulerSliderOptions = {
    formatValue: String,
    ...options,
    ...range,
    onChange: (value) => {
      seen.push(value);
      options.onChange?.(value);
    },
    onChangeEnd: (value) => ends.push(value),
  };
  const ruler = attachRulerSlider(root, settings);
  detach = () => ruler.destroy();
  const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  return {
    root,
    ruler,
    settings,
    seen,
    ends,
    scale: find("[data-ruler-scale]"),
    tape: find("[data-ruler-tape]"),
    number: find("[data-ruler-number]"),
    input: find<HTMLInputElement>("input"),
  };
}
let time = 0;
const send = (target: EventTarget, type: string, x: number, wait = 40) => {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: 80,
    pointerId: 1,
    isPrimary: true,
    buttons: 1,
    pointerType: "touch",
  });
  Object.defineProperty(event, "timeStamp", { value: (time += wait) });
  target.dispatchEvent(event);
};
const drag = (scale: HTMLElement, dx: number, { release = "pointerup" as string | false, rests = true } = {}) => {
  const start = 150 + Math.sign(dx) * 7;
  send(scale, "pointerdown", 150);
  send(window, "pointermove", start);
  for (let i = 1; i <= 8; i++) send(window, "pointermove", start + (dx * i) / 8, 12);
  if (rests) for (let i = 0; i < 4; i++) send(window, "pointermove", start + dx);
  if (release) send(window, release, start + dx, 12);
};
/** Marks from the needle to the start of the tape. */
const placeOf = (tape: HTMLElement) => Number(tape.dataset.base) - new DOMMatrix(getComputedStyle(tape).transform).e / 20;
const settled = async (root: HTMLElement) => {
  for (let i = 0; i < 90 && root.hasAttribute("data-active"); i++) await sleep(50);
};

describe("ruler scale", () => {
  it("has round values and long marks on round numbers", () => {
    const range = { min: 40, max: 120, step: 0.1 };
    expect(rulerSteps(range)).toBe(800);
    expect(rulerValue(3, range)).toBe(40.3);
    expect(rulerIndex(40.3, range)).toBe(3);
    expect(rulerIndex(999, range)).toBe(800);
    const odd = { min: 3, max: 40, step: 1 };
    expect(rulerSpan(0, 20, 5, odd).labels.map((mark) => rulerValue(mark, odd))).toEqual([5, 10, 15, 20]);
    expect(rulerSpan(1, 3, 10, { min: 1, max: 5, step: 1 })).toMatchObject({ labels: [], majorFrom: -1 });
  });
});

describe("ruler slider", () => {
  it("a slow drag goes along with the finger and ends on a mark", async () => {
    const { root, scale, tape, number, input, seen, ends } = mount({ value: 50 });
    drag(scale, -47, { release: false });
    expect(placeOf(tape)).toBeCloseTo(52.35, 1);
    send(window, "pointerup", 96);
    await settled(root);
    expect(placeOf(tape)).toBeCloseTo(52, 3);
    expect(input.value).toBe("52");
    expect(input.getAttribute("aria-valuetext")).toBe("52");
    expect(number.textContent).toBe("52");
    expect(number.children.length).toBe(0);
    expect(seen).toEqual([51, 52]);
    expect(ends).toEqual([52]);
  });

  it("glides on after a flick; a finger stops it on the nearest mark", async () => {
    const { root, scale, tape, ends } = mount({ value: 20 });
    drag(scale, -160, { rests: false });
    await sleep(120);
    const caught = placeOf(tape);
    expect(caught).toBeGreaterThan(28);
    send(scale, "pointerdown", 150);
    await sleep(60);
    const still = placeOf(tape);
    await sleep(60);
    expect(placeOf(tape)).toBe(still);
    expect(ends).toEqual([]);
    send(window, "pointerup", 150);
    await settled(root);
    expect(ends).toEqual([Math.round(still)]);
    expect(placeOf(tape)).toBeCloseTo(Math.round(still), 3);
  });

  it("pulls back at the ends", async () => {
    const { root, scale, tape, seen } = mount({ value: 1 });
    drag(scale, 200, { release: false });
    expect(placeOf(tape)).toBeLessThan(-1);
    expect(placeOf(tape)).toBeGreaterThan(-4.5);
    send(window, "pointerup", 357);
    await settled(root);
    expect(placeOf(tape)).toBeCloseTo(0, 3);
    expect(seen).toEqual([0]);
  });

  it("a cancelled finger goes back to where it was", async () => {
    const { root, scale, ruler, ends } = mount({ value: 50 });
    drag(scale, -100, { release: "pointercancel" });
    await settled(root);
    expect(ruler.value).toBe(50);
    expect(ends).toEqual([50]);
  });

  it("a tap on a mark goes there", async () => {
    const { root, scale, ruler } = mount({ value: 50 });
    const box = scale.getBoundingClientRect();
    send(scale, "pointerdown", box.left + 150 + 82);
    send(window, "pointerup", box.left + 150 + 82);
    await settled(root);
    expect(ruler.value).toBe(54);
  });

  it("the range input moves it at once, the ruler follows", async () => {
    const { root, ruler, input, tape, seen, ends } = mount({ value: 50, step: 0.5, max: 90 });
    input.value = "51.5";
    ruler.input(new Event("input"));
    expect(seen).toEqual([51.5]);
    expect(ruler.value).toBe(51.5);
    await settled(root);
    expect(placeOf(tape)).toBeCloseTo(103, 3);
    expect(ends).toEqual([51.5]);
    expect(seen).toEqual([51.5]);
  });

  it("a value from outside is shown without a report, not while a finger is down; form reset", async () => {
    const { root, scale, ruler, input, number, seen, ends } = mount({ value: 50 });
    ruler.show(60);
    await settled(root);
    expect(number.textContent).toBe("60");
    expect(input.value).toBe("60");
    expect([seen, ends]).toEqual([[], []]);
    drag(scale, -30, { release: false });
    ruler.show(10);
    expect(ruler.value).toBeGreaterThan(59);
    send(window, "pointerup", 113);
    await settled(root);
    input.form!.reset();
    await sleep(30);
    await settled(root);
    expect(ruler.value).toBe(50);
    expect(new FormData(input.form!).get("weight")).toBe("50");
  });

  it("a ruler of a hundred thousand marks keeps a handful of elements and does not travel all the way", async () => {
    const { root, ruler, tape } = mount({ value: 10, max: 100_000 });
    ruler.show(90_000);
    await settled(root);
    expect(placeOf(tape)).toBeCloseTo(90_000, 3);
    expect(tape.querySelectorAll("[data-ruler-label]").length).toBeLessThan(80);
    expect(Math.abs(new DOMMatrix(getComputedStyle(tape).transform).e)).toBeLessThan(10_000);
    const labels = [...tape.querySelectorAll<HTMLElement>("[data-ruler-label]:not([hidden])")];
    expect(labels.some((label) => label.textContent === "90000" && Number(label.style.getPropertyValue("--at")) === 90_000 - Number(tape.dataset.base))).toBe(
      true,
    );
    expect(labels.every((label) => label.className === "mark")).toBe(true);
  });

  it("digits are as far on as the finger, and stand still near a mark", () => {
    const { scale, number } = mount({ value: 9 });
    drag(scale, -2, { release: false });
    const stage = () => number.querySelector<HTMLElement>("[data-text-stage]")!;
    const faces = () =>
      [...stage().children].map((column) => [...column.children].map((face) => Math.round(new DOMMatrix(getComputedStyle(face).transform).f)));
    expect(faces()[0]).toEqual([0, 44]);
    send(window, "pointermove", 143 - 10);
    expect(faces()[0]).toEqual([-22, 22]);
    expect([...stage().children].map((column) => column.textContent)).toEqual(["90", "1"]);
    // The number gets longer: its middle stays where it is.
    expect(number.parentElement!.style.transform).not.toBe("");
  });

  it("a number that comes later, or anywhere in the root, is geared too", async () => {
    const { root, scale, ruler: first, settings, number } = mount({ value: 20 });
    const value = number.parentElement!;
    first.destroy();
    value.remove();
    const ruler = attachRulerSlider(root, settings);
    detach = () => ruler.destroy();
    drag(scale, -40);
    await sleep(900);
    expect(ruler.value).not.toBe(20);
    number.textContent = "20";
    root.append(value);
    drag(scale, -40);
    await sleep(1200);
    expect(number.textContent).toBe(String(ruler.value));
  });

  it("does nothing when disabled and turns around on right to left pages", async () => {
    const off = mount({ value: 50, isDisabled: true });
    drag(off.scale, -60);
    expect(off.root.hasAttribute("data-active")).toBe(false);
    detach!();
    host!.remove();
    const { root, scale, ruler } = mount({ value: 50 }, "rtl");
    drag(scale, 60);
    await settled(root);
    expect(ruler.value).toBe(53);
  });

  it("another range: the value stays inside", () => {
    const { ruler, settings, input, number } = mount({ value: 50 });
    settings.max = 30;
    input.max = "30";
    ruler.refresh();
    expect(ruler.value).toBe(30);
    expect(number.textContent).toBe("30");
  });
});
