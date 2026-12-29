// `@rivetjs/cdk/slide-to-confirm` in Chromium: the end of the way, letters taken in, waiting and both answers, keys, RTL.
import { afterEach, describe, expect, it } from "vitest";
import { attachSlideToConfirm, type SlideToConfirmOptions, type SlideToConfirmState } from "../slide-to-confirm/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const CSS = `[data-slide-to-confirm]{position:relative;height:60px;font:600 16px sans-serif;font-kerning:none}
[data-slide-half]{position:absolute;top:0;bottom:0;width:calc(50% + .5px);overflow:hidden}[data-slide-half=left]{left:0}[data-slide-half=right]{right:0}
[data-slide-half]>*{position:absolute;top:0;bottom:0;width:calc(200% - 1px);border-radius:30px;background:#111}[data-slide-half=left]>*{left:0}[data-slide-half=right]>*{right:0}
[data-slide-label]{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;white-space:pre;color:#fff}
.window{position:absolute;inset:4px;overflow:hidden;border-radius:26px}[data-slide-fill]{position:absolute;inset:0;background:#fff;border-radius:26px}
[data-slide-action]{position:absolute;inset-inline-start:0;top:0;white-space:nowrap;opacity:0}
[data-slide-thumb]{position:absolute;inset-inline-start:4px;top:4px;width:52px;height:52px;background:#fff}
.end{position:absolute;inset:0;display:grid;place-items:center}[data-slide-result]{display:flex;column-gap:8px;white-space:nowrap}[data-slide-result] i{width:24px;height:24px}`;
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
<div data-slide-label><span data-slide-text>Slide to pay</span></div><div data-slide-hint></div><div class="window"><div data-slide-fill></div><span data-slide-action>Pay now</span></div>
<div data-slide-thumb role="slider" tabindex="0"></div><div class="end"><div data-slide-result><i></i><span data-slide-result-label>Paid</span></div></div></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-slide-to-confirm]")!;
  const states: SlideToConfirmState[] = [];
  const slide = attachSlideToConfirm(root, {
    ...options,
    onStateChange: (state, error) => {
      states.push(state);
      options.onStateChange?.(state, error);
    },
  });
  detach = () => slide.destroy();
  return { root, slide, states, thumb: root.querySelector<HTMLElement>("[data-slide-thumb]")!, text: root.querySelector<HTMLElement>("[data-slide-text]")! };
}
let time = 0;
const send = (target: EventTarget, type: string, x: number) => {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: 30,
    pointerId: 1,
    isPrimary: true,
    buttons: 1,
    pointerType: "touch",
  });
  Object.defineProperty(event, "timeStamp", { value: (time += 40) });
  target.dispatchEvent(event);
};
/** Slow, and it rests before letting go. */
const slideBy = (thumb: HTMLElement, dx: number, release: "pointerup" | "pointercancel" | false = "pointerup") => {
  const start = 200 + Math.sign(dx) * 7;
  send(thumb, "pointerdown", 200);
  send(window, "pointermove", start);
  for (let i = 1; i <= 5; i++) send(window, "pointermove", start + (dx * i) / 5);
  for (let i = 0; i < 4; i++) send(window, "pointermove", start + dx);
  if (release) send(window, release, start + dx);
};
const xOf = (element: Element) => Math.round(new DOMMatrix(getComputedStyle(element).transform).e);
const press = (slide: { key(event: KeyboardEvent): void }, key: string) => slide.key(new KeyboardEvent("keydown", { key, cancelable: true }));

describe("slide to confirm", () => {
  it("letters go under the thumb where they stand, also when the words lie in a box of their own", () => {
    const { root, thumb } = mount();
    const label = root.querySelector<HTMLElement>("[data-slide-label]")!;
    const row = document.createElement("div");
    row.style.cssText = "position:absolute;inset:0 0 0 80px";
    label.replaceWith(row);
    row.append(label);
    slideBy(thumb, 60, false);
    const letters = [...root.querySelectorAll<HTMLElement>("[data-slide-letters] > span")];
    const edge = thumb.getBoundingClientRect().right;
    for (const letter of letters) {
      const { left, width } = letter.getBoundingClientRect();
      if (left + width / 2 > edge + 40) expect(Number(getComputedStyle(letter).opacity), letter.textContent!).toBeGreaterThan(0.8);
    }
    expect(letters.some((letter) => letter.getBoundingClientRect().left > edge + 40)).toBe(true);
  });

  it("goes back below 92 % and leaves the plain text", async () => {
    let calls = 0;
    const { root, thumb, text, states } = mount({ onConfirm: () => calls++ });
    slideBy(thumb, 200);
    await sleep(900);
    expect(calls).toBe(0);
    expect(states).toEqual([]);
    expect(xOf(thumb)).toBe(0);
    expect(root.hasAttribute("data-active")).toBe(false);
    expect(root.querySelector("[data-slide-letters]")).toBe(null);
    expect(text.style.visibility).toBe("");
  });

  it("takes the letters in near the thumb and centres the new text on the way that is done", () => {
    const { root, thumb } = mount();
    slideBy(thumb, 120, false);
    const letters = [...root.querySelectorAll<HTMLElement>("[data-slide-letters] > span")];
    expect(letters.map((letter) => letter.textContent).join("")).toBe("Slide to pay");
    expect(Number(letters[0]!.style.opacity)).toBe(0);
    expect(Number(letters.at(-1)!.style.opacity)).toBeGreaterThan(0.5);
    const action = root.querySelector<HTMLElement>("[data-slide-action]")!.getBoundingClientRect();
    expect(action.left + action.width / 2 - root.getBoundingClientRect().left).toBeCloseTo(4 + 60, 0);
    send(window, "pointercancel", 0);
  });

  it("letters stand where the text stood", () => {
    const { root, thumb, text } = mount();
    const before = text.getBoundingClientRect();
    send(thumb, "pointerdown", 200);
    send(window, "pointermove", 207);
    const letters = [...root.querySelectorAll<HTMLElement>("[data-slide-letters] > span")];
    expect(letters[0]!.getBoundingClientRect().left).toBeCloseTo(before.left, 0);
    expect(letters.at(-1)!.getBoundingClientRect().right).toBeCloseTo(before.right, 0);
    send(window, "pointercancel", 207);
  });

  it("confirms at the end, waits as a circle, and opens into the answer", async () => {
    let finish: (() => void) | undefined;
    const { root, thumb, states, slide } = mount({ onConfirm: () => new Promise<void>((resolve) => (finish = resolve)) });
    slideBy(thumb, 230);
    expect(states).toEqual(["waiting"]);
    expect(finish).toBeDefined();
    await sleep(900);
    const [left, right] = [...root.querySelectorAll<HTMLElement>("[data-slide-half] > *")].map((half) => half.getBoundingClientRect());
    expect(right!.right - left!.left).toBeCloseTo(60, 0);
    slideBy(thumb, 230);
    expect(states).toEqual(["waiting"]);
    finish!();
    await sleep(900);
    expect(slide.state).toBe("done");
    const [first, second] = [...root.querySelectorAll<HTMLElement>("[data-slide-half] > *")].map((half) => half.getBoundingClientRect());
    expect(second!.right - first!.left).toBeGreaterThan(90);
    expect(second!.right - first!.left).toBeLessThan(200);
    expect(getComputedStyle(root.querySelector("[data-slide-result-label]")!).opacity).toBe("1");
    slide.reset();
    await sleep(700);
    expect(states).toEqual(["waiting", "done", "idle"]);
    expect(xOf(root.querySelector("[data-slide-half] > *")!)).toBe(0);
    expect(root.hasAttribute("data-active")).toBe(false);
  });

  it("springs back with the error, and works again", async () => {
    let calls = 0;
    const errors: unknown[] = [];
    const { root, thumb, states } = mount({
      resetAfter: 100,
      onConfirm: async () => {
        if (++calls === 1) throw new Error("offline");
      },
      onStateChange: (state, error) => {
        if (error) errors.push(error);
      },
    });
    slideBy(thumb, 240);
    await sleep(1500);
    expect((errors[0] as Error).message).toBe("offline");
    expect(root.hasAttribute("data-failed")).toBe(true);
    expect(xOf(thumb)).toBe(0);
    slideBy(thumb, 240);
    expect(root.hasAttribute("data-failed")).toBe(false);
    await sleep(800);
    expect(states).toEqual(["waiting", "idle", "waiting", "done", "idle"]);
  });

  it("a cancelled finger goes back, also from the end", () => {
    let calls = 0;
    const { thumb } = mount({ onConfirm: () => calls++ });
    slideBy(thumb, 240, "pointercancel");
    expect(calls).toBe(0);
  });

  it("keys: arrows move, Enter confirms at the end only, leaving goes back", async () => {
    let calls = 0;
    const { slide, thumb } = mount({ onConfirm: () => calls++ });
    press(slide, "ArrowRight");
    expect(thumb.getAttribute("aria-valuenow")).toBe("20");
    press(slide, "Enter");
    expect(calls).toBe(0);
    slide.blur();
    expect(thumb.getAttribute("aria-valuenow")).toBe("0");
    press(slide, "End");
    expect(thumb.getAttribute("aria-valuetext")).toBe("Press Enter to confirm");
    press(slide, "ArrowLeft");
    press(slide, "ArrowUp");
    press(slide, "Enter");
    expect(calls).toBe(1);
  });

  it("right to left, disabled, and progress", async () => {
    const seen: number[] = [];
    let calls = 0;
    const { thumb, root } = mount({ onConfirm: () => calls++, onProgress: (value) => seen.push(value) }, "rtl");
    slideBy(thumb, -240);
    expect(calls).toBe(1);
    expect(seen.at(-1)).toBe(1);
    expect(root.style.getPropertyValue("--slide-progress")).toBe("1.000");
    detach!();
    host!.remove();
    const other = mount({ isDisabled: true, onConfirm: () => calls++ });
    slideBy(other.thumb, 240);
    press(other.slide, "End");
    expect(calls).toBe(1);
    expect(xOf(other.thumb)).toBe(0);
  });

  it("goes back when it is disabled while the finger is at the end", async () => {
    let calls = 0;
    let isDisabled = false;
    const options = { onConfirm: () => calls++ } as SlideToConfirmOptions;
    const { root, thumb } = mount(options);
    detach!();
    const slide = attachSlideToConfirm(root, {
      onConfirm: () => calls++,
      get isDisabled() {
        return isDisabled;
      },
    });
    detach = () => slide.destroy();
    thumb.addEventListener("pointerdown", slide.press);
    slideBy(thumb, 260, false);
    isDisabled = true;
    send(window, "pointerup", 467);
    await sleep(900);
    expect(calls).toBe(0);
    expect(xOf(thumb)).toBe(0);
  });

  it("content of the app in the label: it fades as a whole and is never rebuilt, and plain words are letters again", async () => {
    const { root, thumb } = mount({ onConfirm: () => Promise.reject(new Error("no")) });
    const label = root.querySelector<HTMLElement>("[data-slide-label]")!;
    label.innerHTML = "<span>Slide to pay <b>$48</b></span>";
    const bold = label.querySelector("b")!;
    slideBy(thumb, 130, false);
    expect(root.querySelector("[data-slide-letters]")).toBeNull();
    expect(label.contains(bold)).toBe(true);
    const half = Number(getComputedStyle(label).opacity);
    expect(half).toBeGreaterThan(0.05);
    expect(half).toBeLessThan(0.8);
    expect(xOf(label)).toBeGreaterThan(40);
    send(window, "pointercancel", 0);
    await sleep(900);
    expect([label.style.opacity, label.style.transform]).toEqual(["", ""]);
    slideBy(thumb, 300);
    // The words for a failure are plain.
    label.innerHTML = "<span data-slide-text>Failed</span>";
    await sleep(500);
    expect(root.querySelectorAll("[data-slide-letters] > span")).toHaveLength(6);
    expect(label.style.opacity).toBe("");
    await sleep(900);
    expect(getComputedStyle(label.firstElementChild!).visibility).toBe("visible");
  });

  it("parts that are not there are left out", async () => {
    const { root, thumb } = mount();
    detach!();
    for (const part of ["label", "hint", "action", "result"]) root.querySelector(`[data-slide-${part}]`)!.remove();
    const slide = attachSlideToConfirm(root);
    detach = () => slide.destroy();
    slideBy(thumb, 300);
    await sleep(700);
    expect(slide.state).toBe("done");
  });

  it("goes to a state the app asks for, without asking the app", async () => {
    let calls = 0;
    const { root, slide, states } = mount({ onConfirm: () => calls++ });
    slide.show("waiting");
    expect(root.dataset["state"]).toBe("waiting");
    await sleep(700);
    expect(slide.state).toBe("waiting");
    slide.show("done");
    await sleep(900);
    expect(Number(getComputedStyle(root.querySelector("[data-slide-result-label]")!).opacity)).toBe(1);
    slide.show("idle");
    await sleep(900);
    expect(root.hasAttribute("data-state")).toBe(false);
    slide.show("done");
    await sleep(60);
    expect(Number(getComputedStyle(root.querySelector("[data-slide-result-label]")!).opacity)).toBe(0);
    slide.show("idle");
    await sleep(900);
    slide.show("done", true);
    await sleep(40);
    expect(Number(getComputedStyle(root.querySelector("[data-slide-result-label]")!).opacity)).toBe(1);
    expect(document.getAnimations()).toHaveLength(0);
    expect(calls).toBe(0);
    expect(states).toEqual(["waiting", "done", "idle", "waiting", "done", "idle", "waiting", "done"]);
  });
});
