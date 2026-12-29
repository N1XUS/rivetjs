// `@rivetjs/cdk/slide-to-confirm` in Chromium: taps, keys with a direction, words and widths that change while the bar moves.
import { afterEach, expect, it } from "vitest";
import { attachSlideToConfirm, type SlideToConfirmOptions } from "../slide-to-confirm/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const CSS = `[data-slide-to-confirm]{position:relative;height:60px;font:600 16px sans-serif}
[data-slide-half]{position:absolute;top:0;bottom:0;width:50%;overflow:hidden}[data-slide-half=left]{left:0}[data-slide-half=right]{right:0}
[data-slide-half]>*{position:absolute;top:0;bottom:0;width:200%;border-radius:30px}[data-slide-half=left]>*{left:0}[data-slide-half=right]>*{right:0}
[data-slide-label]{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
[data-slide-thumb]{position:absolute;inset-inline-start:4px;top:4px;width:52px;height:52px}[data-slide-result]{display:flex;width:max-content;column-gap:8px}`;
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
});
function mount(options: SlideToConfirmOptions = {}, dir = "ltr") {
  host = document.createElement("div");
  host.dir = dir;
  host.style.width = "300px";
  host.innerHTML = `<style>${CSS}</style><div data-slide-to-confirm><div data-slide-half="left"><div></div></div><div data-slide-half="right"><div></div></div>
<div data-slide-label><span data-slide-text>Pay</span></div><div data-slide-thumb tabindex="0"></div><div data-slide-result><i>x</i><span data-slide-result-label>Paid</span></div></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-slide-to-confirm]")!;
  const slide = attachSlideToConfirm(root, options);
  detach = () => slide.destroy();
  const part = (name: string) => root.querySelector<HTMLElement>(`[data-slide-${name}]`)!;
  return { root, slide, thumb: part("thumb"), text: part("text"), half: root.querySelector<HTMLElement>("[data-slide-half] > *")! };
}
const pointer = (target: EventTarget, type: string, x: number) =>
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: 30, pointerId: 1, isPrimary: true, buttons: 1, pointerType: "touch" }),
  );
const tap = (thumb: HTMLElement) => {
  pointer(thumb, "pointerdown", 30);
  pointer(window, "pointerup", 30);
};
const xOf = (element: Element) => Math.round(new DOMMatrix(getComputedStyle(element).transform).e);

it("a tap shows the way and comes back, and confirms once the keys have gone to the end", async () => {
  let calls = 0;
  const { root, slide, thumb } = mount({ onConfirm: () => calls++ });
  tap(thumb);
  await sleep(90);
  expect(xOf(thumb)).toBeGreaterThan(4);
  await sleep(900);
  expect([xOf(thumb), root.hasAttribute("data-active"), calls]).toEqual([0, false, 0]);
  slide.key(new KeyboardEvent("keydown", { key: "End" }));
  await sleep(700);
  expect(xOf(thumb)).toBe(240);
  expect(root.hasAttribute("data-near")).toBe(true);
  tap(thumb);
  expect([calls, slide.state]).toEqual([1, "waiting"]);
});

it("keys follow the direction of the page, and a held Enter or a shortcut does nothing", () => {
  let calls = 0;
  const { slide, thumb } = mount({ onConfirm: () => calls++ }, "rtl");
  const press = (key: string, more: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent("keydown", { key, cancelable: true, ...more });
    slide.key(event);
    return [thumb.getAttribute("aria-valuenow"), event.defaultPrevented];
  };
  expect(press("ArrowLeft")).toEqual(["20", true]);
  expect(press("ArrowUp")).toEqual(["40", true]);
  expect(press("ArrowRight")).toEqual(["20", true]);
  expect(press("ArrowLeft", { altKey: true })).toEqual(["20", false]);
  expect(press("a")).toEqual(["20", false]);
  expect(press("End")).toEqual(["100", true]);
  expect(press("Enter", { repeat: true })).toEqual(["100", true]);
  expect(calls).toBe(0);
  expect(press("Home")).toEqual(["0", true]);
  press("End");
  press(" ");
  expect(calls).toBe(1);
});

it("words that change while the bar moves become new letters at the next movement", async () => {
  const { root, slide, text } = mount();
  const letters = () => [...root.querySelectorAll("[data-slide-letters] > span")].map((letter) => letter.textContent);
  slide.key(new KeyboardEvent("keydown", { key: "ArrowUp" }));
  expect(letters()).toEqual(["P", "a", "y"]);
  expect(text.style.visibility).toBe("hidden");
  slide.blur();
  await sleep(900);
  expect([letters(), text.style.visibility]).toEqual([[], ""]);
  text.textContent = "ادفع الآن";
  slide.key(new KeyboardEvent("keydown", { key: "ArrowUp" }));
  expect(letters()).toEqual(["ادفع ", "الآن"]);
});

it("another width while it waits keeps the circle in the middle, and an answer after a reset is dropped", async () => {
  let finish!: () => void;
  const states: string[] = [];
  const { root, slide, half } = mount({
    onConfirm: () => new Promise<void>((resolve) => (finish = resolve)),
    onStateChange: (state) => states.push(state),
  });
  slide.confirm();
  await sleep(700);
  expect(xOf(half)).toBe(120);
  root.style.width = "200px";
  await sleep(60);
  expect(xOf(half)).toBe(70);
  slide.reset();
  finish();
  await sleep(700);
  expect(xOf(half)).toBe(0);
  expect(states).toEqual(["waiting", "idle"]);
});
