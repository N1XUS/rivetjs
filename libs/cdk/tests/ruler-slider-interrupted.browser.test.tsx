// `@rivetjs/cdk/ruler-slider` in Chromium, interrupted: every key, a scroll that begins on it, a second finger, gone in the middle, a
// number that is exchanged while it moves, and what a move of the finger may cost.
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { attachRulerSlider, rulerIndex, rulerSpan, type RulerSliderOptions } from "../ruler-slider/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
  vi.restoreAllMocks();
});

const CSS = `[data-ruler-slider]{width:300px;--gap:20px;--ruler-line:2px}[data-ruler-value]{display:flex;justify-content:center;font:600 40px/1.1 sans-serif}
[data-ruler-number]{position:relative;display:inline-block}[data-ruler-scale]{position:relative;height:60px;overflow:hidden}[data-ruler-tape]{position:absolute;inset-inline-start:50%;top:0;width:0}
[data-ruler-minor],[data-ruler-major]{position:absolute;height:20px;inset-inline-start:calc(var(--from)*var(--gap) - 1px);width:calc(var(--marks)*var(--gap) + 2px)}[hidden]{display:none}`;

function mount(value: number, options: Partial<RulerSliderOptions> = {}) {
  const range = { min: 0, max: 100, step: 1 };
  const base = rulerIndex(value, range);
  const span = rulerSpan(base - 40, base + 40, 5, range);
  host = document.createElement("div");
  host.innerHTML = `<style>${CSS}</style><div data-ruler-slider><div data-ruler-value><span data-ruler-number>${value}</span></div>
<div data-ruler-scale><div data-ruler-tape data-base="${base}"><div data-ruler-minor data-from="${span.from}" data-to="${span.to}" style="--from:${span.from - base};--marks:${span.to - span.from}"></div>
<div data-ruler-major data-from="0" data-to="0"></div><span data-ruler-label></span></div></div><input data-ruler-input type="range" min="0" max="100" value="${value}"></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-ruler-slider]")!;
  const log: string[] = [];
  const settings: RulerSliderOptions = {
    ...range,
    formatValue: String,
    onChange: (next) => log.push(`change ${next}`),
    onChangeEnd: (next) => log.push(`end ${next}`),
    ...options,
  };
  const ruler = attachRulerSlider(root, settings);
  detach = () => ruler.destroy();
  const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const input = find<HTMLInputElement>("input");
  input.addEventListener("input", (event) => ruler.input(event));
  return { root, ruler, settings, log, input, scale: find("[data-ruler-scale]"), tape: find("[data-ruler-tape]"), number: find("[data-ruler-number]") };
}
const send = (target: EventTarget, type: string, x: number, y = 80, init: PointerEventInit = {}) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      pointerId: 1,
      isPrimary: true,
      buttons: 1,
      pointerType: "touch",
      ...init,
    }),
  );
const dragTo = (scale: Element, x: number) => {
  send(scale, "pointerdown", 150);
  for (let i = 1; i <= 8; i++) send(window, "pointermove", 150 + ((x - 150) * i) / 8);
};
const settled = async (root: HTMLElement) => {
  for (let i = 0; i < 90 && root.hasAttribute("data-active"); i++) await sleep(50);
};

describe("ruler slider, interrupted", () => {
  it("every key moves the value at once and is reported once, also while the ruler still moves", async () => {
    const { root, ruler, log, input, number } = mount(50);
    input.focus();
    const seen: number[] = [];
    for (const name of ["ArrowRight", "ArrowUp", "ArrowLeft", "ArrowDown", "PageUp", "PageDown", "Home", "End", "ArrowRight"]) {
      await userEvent.keyboard(`{${name}}`);
      seen.push(ruler.value);
    }
    expect(seen).toEqual([51, 52, 51, 50, 60, 50, 0, 100, 100]);
    await settled(root);
    expect(log).toEqual(["change 51", "change 52", "change 51", "change 50", "change 60", "change 50", "change 0", "change 100", "end 100"]);
    expect(number.textContent).toBe("100");
  });

  it("a scroll that begins on it changes nothing", () => {
    const { root, ruler, log, scale } = mount(50);
    send(scale, "pointerdown", 150);
    for (let i = 1; i <= 8; i++) send(window, "pointermove", 150 + i, 80 - i * 12);
    send(window, "pointercancel", 158, -16);
    expect([ruler.value, log.length, root.hasAttribute("data-active")]).toEqual([50, 0, false]);
  });

  it("a second finger moves nothing and lets nothing go", async () => {
    const { root, ruler, tape, scale } = mount(50);
    dragTo(scale, 90);
    const before = [ruler.value, tape.style.transform];
    const second = { pointerId: 2, isPrimary: false };
    send(scale, "pointerdown", 100, 80, second);
    send(window, "pointermove", 10, 80, second);
    send(window, "pointerup", 10, 80, second);
    expect([ruler.value, tape.style.transform]).toEqual(before);
    expect(root.hasAttribute("data-active")).toBe(true);
    send(window, "pointercancel", 90);
    await settled(root);
    expect(ruler.value).toBe(50);
  });

  it("gone while a finger moves it, and while it glides: only the text is left, and nobody is told", async () => {
    for (const isLetGo of [false, true]) {
      const { root, ruler, log, number, scale } = mount(50);
      dragTo(scale, 90);
      if (isLetGo) send(window, "pointerup", 90);
      expect(number.childElementCount).toBe(1);
      const reported = log.length;
      ruler.destroy();
      send(window, "pointermove", 20);
      send(window, "pointerup", 20);
      await sleep(80);
      expect([number.childElementCount, number.getAttribute("style"), root.hasAttribute("data-active")]).toEqual([0, null, false]);
      expect(log.length).toBe(reported);
      host!.remove();
    }
  });

  it("another number takes over with the next movement, and the first one is left as text", async () => {
    const { root, input, number, scale } = mount(50);
    dragTo(scale, 90);
    send(window, "pointerup", 90);
    const next = number.cloneNode() as HTMLElement;
    next.textContent = "50";
    number.replaceWith(next);
    input.value = "60";
    input.dispatchEvent(new Event("input"));
    expect(number.childElementCount).toBe(0);
    await sleep(60);
    expect(next.childElementCount).toBe(1);
    await settled(root);
    expect([next.textContent, next.childElementCount]).toEqual(["60", 0]);
  });

  it("a move of the finger measures nothing and makes no elements", () => {
    const { log, scale } = mount(50);
    dragTo(scale, 120);
    const reads = [
      vi.spyOn(Element.prototype, "getBoundingClientRect"),
      vi.spyOn(Element.prototype, "querySelector"),
      vi.spyOn(Element.prototype, "querySelectorAll"),
      vi.spyOn(window, "getComputedStyle"),
      vi.spyOn(document, "createElement"),
    ];
    const reported = log.length;
    for (let i = 0; i < 40; i++) send(window, "pointermove", 120 - i * 5);
    expect(reads.map((spy) => spy.mock.calls.length)).toEqual([0, 0, 0, 0, 0]);
    expect(log.length).toBeGreaterThan(reported + 5);
    send(window, "pointercancel", 0);
  });
});
