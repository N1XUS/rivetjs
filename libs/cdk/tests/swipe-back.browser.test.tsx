// `@rivetjs/cdk/swipe-back` in Chromium: where a swipe may start, where the page goes on release, its progress, layers inside the page,
// `onBack` in its three uses, focus, right to left, reduced motion.
import { afterEach, describe, expect, it, vi } from "vitest";
import { attachSwipeBack, type SwipeBackController, type SwipeBackOptions } from "../swipe-back/index.tsx";

const CSS = `[data-swipe-back]{position:relative;overflow:clip;width:400px;height:300px}
[data-swipe-back-page],[data-swipe-back-under],[data-swipe-back-dim]{position:absolute;inset:0;background:#fff}
[data-swipe-back-dim]{opacity:0;background:#000}
.strip{overflow-x:auto;width:200px;height:40px}.strip>div{width:600px;height:20px}`;

let host: HTMLElement | undefined;
let swipe: SwipeBackController | undefined;
let time = 0;
afterEach(() => {
  swipe?.destroy();
  swipe = undefined;
  host?.remove();
  vi.restoreAllMocks();
});

function mount(options: SwipeBackOptions = {}, isOpen = true, attrs = "") {
  host = document.createElement("div");
  host.innerHTML = `<style>${CSS}</style><div data-swipe-back ${isOpen ? "data-open" : ""} ${attrs}>
    <div data-swipe-back-under ${isOpen ? "inert" : ""}><button id="row">Row</button></div><div data-swipe-back-dim></div>
    <div data-swipe-back-page ${isOpen ? "" : "inert"}><button data-swipe-back-button>Back</button>
      <div data-swipe-back-layer data-shift="-40%" data-grow="1.2" data-fade="0.5" style="width:100px;height:50px"></div>
      <div class="strip"><div></div></div><div role="slider" tabindex="0" style="height:20px"></div></div></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-swipe-back]")!;
  swipe = attachSwipeBack(root, options);
  const find = (selector: string) => root.querySelector<HTMLElement>(selector)!;
  return { root, find, page: find("[data-swipe-back-page]"), under: find("[data-swipe-back-under]"), dim: find("[data-swipe-back-dim]") };
}
const send = (target: EventTarget, type: string, x: number, step = 40) => {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: 200,
    pointerId: 1,
    isPrimary: true,
    buttons: 1,
    pointerType: "touch",
  });
  Object.defineProperty(event, "timeStamp", { value: (time += step) });
  target.dispatchEvent(event);
};
const drag = (target: EventTarget, from: number, dx: number, release: "pointerup" | "pointercancel" | false = "pointerup", isFlick = false) => {
  const left = host!.querySelector("[data-swipe-back]")!.getBoundingClientRect().left;
  const start = left + from + Math.sign(dx) * 7;
  send(target, "pointerdown", left + from);
  for (let i = 0; i <= 5; i++) send(window, "pointermove", start + (dx * i) / 5, isFlick ? 8 : 40);
  if (!isFlick) for (let i = 0; i < 4; i++) send(window, "pointermove", start + dx);
  if (release) send(window, release, start + dx, isFlick ? 8 : 40);
};
const left = (element: Element) => Math.round(element.getBoundingClientRect().left - element.closest("[data-swipe-back]")!.getBoundingClientRect().left);
const rested = (root: HTMLElement) => vi.waitFor(() => expect(root.hasAttribute("data-swiping")).toBe(false), { timeout: 3000 });

describe("swipe back", () => {
  it("follows the finger, moves the page below and the layers, and tells the progress", () => {
    const seen: number[] = [];
    const { root, page, under, dim, find } = mount({ onProgress: (progress) => seen.push(progress) });
    drag(page, 20, 100, false);
    expect(left(page)).toBe(100);
    expect(left(under)).toBe(-75);
    expect(Number(getComputedStyle(dim).opacity)).toBeCloseTo(0.135, 3);
    expect(root.style.getPropertyValue("--swipe-back-progress")).toBe("0.250");
    expect(seen.at(-1)).toBeCloseTo(0.25, 3);
    const layer = new DOMMatrix(getComputedStyle(find("[data-swipe-back-layer]")).transform);
    expect(layer.e).toBeCloseTo(-10, 1);
    expect(layer.a).toBeCloseTo(1.05, 3);
    expect(Number(getComputedStyle(find("[data-swipe-back-layer]")).opacity)).toBeCloseTo(0.875, 3);
    send(window, "pointermove", 0);
    expect(left(page)).toBe(0);
    send(window, "pointercancel", 0);
  });

  it("the app empties the page and closes it, as a router does on the browser's back button: the content leaves with the page", async () => {
    const { root, page } = mount({ isOpen: () => false });
    const text = document.createElement("p");
    text.textContent = "The note";
    page.append(text);
    await new Promise((done) => setTimeout(done, 80));
    text.remove();
    await Promise.resolve();
    swipe!.close();
    expect(text.isConnected).toBe(true);
    expect(page.lastElementChild).toBe(text);
    await rested(root);
    expect(text.isConnected).toBe(false);
    // Opened again on the way out: the old content is gone at once.
    page.append(text);
    swipe!.open();
    await rested(root);
    text.remove();
    swipe!.close();
    expect(text.isConnected).toBe(true);
    swipe!.open();
    expect(text.isConnected).toBe(false);
    await rested(root);
    // The other order: closed first, emptied after. Several pieces keep their order.
    page.append("Before", text, "After");
    await new Promise((done) => setTimeout(done, 80));
    const whole = page.textContent;
    swipe!.close();
    for (let i = 0; i < 3; i++) page.lastChild!.previousSibling!.previousSibling === text ? text.remove() : page.lastChild!.remove();
    expect(page.textContent).not.toBe(whole);
    await Promise.resolve();
    expect(page.textContent).toBe(whole);
    await rested(root);
    expect(page.textContent).not.toContain("The note");
    // Something that left long ago stays away.
    page.append(text);
    text.remove();
    await new Promise((done) => setTimeout(done, 80));
    swipe!.close();
    expect(text.isConnected).toBe(false);
  });

  it("comes back before the middle and after a cancelled touch", async () => {
    const onBack = vi.fn();
    const { root, page } = mount({ onBack });
    drag(page, 20, 150);
    await rested(root);
    drag(page, 20, 300, "pointercancel");
    await rested(root);
    expect(onBack).not.toHaveBeenCalled();
    expect(left(page)).toBe(0);
    expect(page.style.transform).toBe("");
    expect(swipe!.isOpen).toBe(true);
  });

  it("leaves past the middle, or with a flick", async () => {
    for (const [dx, isFlick] of [
      [200, false],
      [110, true],
    ] as const) {
      let isOpen = true;
      const onBack = vi.fn(() => void (isOpen = false));
      const { root, page, under } = mount({ onBack, isOpen: () => isOpen });
      drag(page, 20, dx, "pointerup", isFlick);
      await vi.waitFor(() => expect(onBack).toHaveBeenCalledTimes(1), { timeout: 3000 });
      await rested(root);
      expect(root.hasAttribute("data-open")).toBe(false);
      expect([page.inert, under.inert]).toEqual([true, false]);
      expect(root.style.getPropertyValue("--swipe-back-progress")).toBe("1.000");
      swipe!.destroy();
      host!.remove();
    }
  });

  it("starts only in its area and not in something that moves sideways itself", () => {
    const { page, find, root } = mount();
    drag(page, 260, 100, false);
    expect(root.hasAttribute("data-swiping")).toBe(false);
    send(window, "pointerup", 0);
    find(".strip").scrollLeft = 80;
    drag(find(".strip > div"), 20, 100, false);
    expect(root.hasAttribute("data-swiping")).toBe(false);
    send(window, "pointerup", 0);
    drag(find("[role=slider]"), 20, 100, false);
    expect(root.hasAttribute("data-swiping")).toBe(false);
    send(window, "pointerup", 0);
    find(".strip").scrollLeft = 0;
    drag(find(".strip > div"), 20, 100, false);
    expect(root.hasAttribute("data-swiping")).toBe(true);
    send(window, "pointercancel", 0);
  });

  it("starts anywhere with startArea 1, and not at all when disabled", () => {
    const options: SwipeBackOptions = { startArea: 1 };
    const { page, root } = mount(options);
    drag(page, 300, 50, false);
    expect(left(page)).toBe(50);
    send(window, "pointercancel", 0);
    swipe!.destroy();
    options.isDisabled = true;
    swipe = attachSwipeBack(root, options);
    drag(page, 20, 100, false);
    expect(root.hasAttribute("data-swiping")).toBe(false);
    send(window, "pointerup", 0);
  });

  it("comes back when the app keeps the page", async () => {
    const { root, page } = mount({ onBack: () => Promise.resolve(), isOpen: () => true });
    swipe!.back();
    await vi.waitFor(() => expect(left(page)).toBeGreaterThan(300), { timeout: 3000 });
    await vi.waitFor(() => expect(left(page)).toBe(0), { timeout: 3000 });
    await rested(root);
    expect(swipe!.isOpen).toBe(true);
    expect(page.inert).toBe(false);
  });

  it("puts the page back at once when only its content changes, after the promise", async () => {
    let settle!: () => void;
    const { root, page } = mount({ onBack: () => new Promise<void>((resolve) => (settle = resolve)) });
    swipe!.back();
    await vi.waitFor(() => expect(settle).toBeTypeOf("function"), { timeout: 3000 });
    await rested(root);
    expect(left(page)).toBeGreaterThanOrEqual(0);
    expect(root.hasAttribute("data-open")).toBe(false);
    settle();
    await vi.waitFor(() => expect(root.hasAttribute("data-open")).toBe(true));
    expect(left(page)).toBe(0);
    expect(root.hasAttribute("data-swiping")).toBe(false);
  });

  it("opens from the side and gives the focus back to what opened it", async () => {
    const { root, page, find } = mount({}, false);
    find("#row").focus();
    swipe!.open();
    expect(document.activeElement).toBe(find("[data-swipe-back-button]"));
    expect(left(page)).toBeGreaterThan(300);
    await rested(root);
    expect(left(page)).toBe(0);
    swipe!.close();
    expect(document.activeElement).toBe(find("#row"));
    await rested(root);
    expect(swipe!.progress).toBe(1);
  });

  it("gives the focus back from a header next to the page", async () => {
    const { root, find } = mount({ onBack: () => {}, isOpen: () => false }, false);
    const header = document.createElement("button");
    root.append(header);
    find("#row").focus();
    swipe!.open();
    header.focus();
    swipe!.back();
    expect(document.activeElement).toBe(find("#row"));
    await rested(root);
  });

  it("goes the other way in right to left", () => {
    const { page, under } = mount({}, true, 'dir="rtl"');
    drag(page, 380, -100, false);
    expect(left(page)).toBe(-100);
    expect(left(under)).toBe(75);
    send(window, "pointercancel", 0);
  });

  it("jumps with reduced motion", async () => {
    const real = window.matchMedia.bind(window);
    vi.spyOn(window, "matchMedia").mockImplementation((query) => (query.includes("reduced-motion") ? ({ matches: true } as MediaQueryList) : real(query)));
    const onBack = vi.fn();
    const { root } = mount({ onBack, isOpen: () => false });
    swipe!.back();
    await Promise.resolve();
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(root.hasAttribute("data-swiping")).toBe(false);
    expect(document.getAnimations()).toHaveLength(0);
  });

  it("leaves the finger to a message, a deck and an open page inside", () => {
    const { page } = mount();
    for (const attribute of ["data-swipe-reply", "data-card-deck", "data-swipe-back data-open"]) {
      page.insertAdjacentHTML("beforeend", `<div ${attribute}><p>inner</p></div>`);
      drag(page.lastElementChild!.firstElementChild!, 20, 100, false);
      expect(left(page), attribute).toBe(0);
      send(window, "pointercancel", 0);
    }
  });

  it("leaves the finger to a ruler, a grid of pictures and anything that keeps the page from scrolling sideways", () => {
    const { page } = mount();
    for (const attributes of ["data-ruler-slider", "data-select-grid", 'style="touch-action:pan-y"', 'style="touch-action:none"', "data-no-drag"]) {
      page.insertAdjacentHTML("beforeend", `<div ${attributes}><p>inner</p></div>`);
      drag(page.lastElementChild!.firstElementChild!, 20, 100, false);
      expect(left(page), attributes).toBe(0);
      send(window, "pointercancel", 0);
    }
    page.insertAdjacentHTML("beforeend", '<button style="touch-action:manipulation">Press</button>');
    drag(page.lastElementChild!, 20, 100, false);
    expect(left(page)).toBe(100);
    send(window, "pointercancel", 0);
  });

  it("pages on pages: each moves its own layers, and gives the focus to its own button", async () => {
    const { page, find } = mount({ isOpen: () => true });
    const layer = find("[data-swipe-back-layer]");
    // The page is a `SwipeBack` itself: what it showed lies below, another page on top.
    page.innerHTML = `<div data-swipe-back data-open style="width:100%;height:100%"><div data-swipe-back-under inert><button data-swipe-back-button id="first">Back</button></div>
      <div data-swipe-back-page><button data-swipe-back-button id="second">Back</button><div data-swipe-back-layer data-shift="-40%" id="deep" style="width:100px;height:50px"></div></div></div>`;
    page.querySelector("[data-swipe-back-under]")!.append(layer);
    const inner = page.querySelector<HTMLElement>("[data-swipe-back]")!;
    const nested = attachSwipeBack(inner, { isOpen: () => false });
    try {
      nested.back();
      await rested(inner);
      expect(document.getElementById("deep")!.style.transform).toBe("");
      drag(document.getElementById("first")!, 20, 100, false);
      // The inner one is closed, so the outer page follows, with the layer that is seen on it and not with the one that is gone.
      expect(new DOMMatrix(getComputedStyle(layer).transform).e).toBeCloseTo(-10, 1);
      expect(document.getElementById("deep")!.style.transform).toBe("");
      send(window, "pointercancel", 0);
    } finally {
      nested.destroy();
    }
  });

  it("a press on the page below ends the way back: the app hears of it before the click", async () => {
    let isOpen = true;
    const onBack = vi.fn(() => void (isOpen = false));
    const { root, page, find } = mount({ onBack, isOpen: () => isOpen });
    swipe!.back();
    await new Promise((done) => setTimeout(done, 60));
    expect(onBack).not.toHaveBeenCalled();
    send(find("#row"), "pointerdown", 0);
    expect(onBack).toHaveBeenCalledTimes(1);
    // The page goes on from where it is.
    expect(left(page)).toBeGreaterThan(0);
    expect(left(page)).toBeLessThan(400);
    swipe!.close();
    // The click opened another one on the way.
    isOpen = true;
    swipe!.open();
    await rested(root);
    expect(left(page)).toBe(0);
    expect(root.hasAttribute("data-open")).toBe(true);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("keeps the focus when the page stays", async () => {
    const { find, root } = mount({ onBack: () => {}, isOpen: () => true });
    find("[data-swipe-back-button]").focus();
    swipe!.back();
    await vi.waitFor(() => expect(find("[data-swipe-back-page]").inert).toBe(false), { timeout: 3000 });
    await rested(root);
    expect(document.activeElement).toBe(find("[data-swipe-back-button]"));
  });

  it("gives the focus back to what was pressed when the press focused nothing", async () => {
    const { find, root } = mount({}, false);
    const row = find("#row");
    row.insertAdjacentHTML("beforebegin", "<button>First</button>");
    // Safari: a tap leaves the focus on the body.
    send(row, "pointerdown", 0);
    (document.activeElement as HTMLElement | null)?.blur();
    swipe!.open();
    await rested(root);
    swipe!.close();
    expect(document.activeElement).toBe(row);
  });
});
