// `@rivetjs/cdk/layered-card` in Chromium: where the card goes and with which speed, what a pull, a wheel and the layer in front do,
// who is asked, and what stays behind.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { attachLayeredCard, type LayeredCardOptions, type LayeredCardProgress } from "../layered-card/index.tsx";
import { isIOS } from "../platform/index.ts";
import { finger } from "./scrolling-finger.ts";

vi.mock("../platform/index.ts", { spy: true });

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** Until the card is at rest: nothing moves it, for two frames. */
const settled = async () => {
  const root = host!.querySelector("[data-layered-card]")!;
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  for (let still = 0, end = performance.now() + 4000; still < 3 && performance.now() < end;) {
    await frame();
    still = root.hasAttribute("data-moving") ? 0 : still + 1;
  }
};
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  detach = undefined;
  host?.remove();
});

/** 500 high, 200 of the card show at rest, bar 50, title 40: full at 250, away at 244 (leave) or 160 (fold). */
function mount(options: LayeredCardOptions = {}, attributes = "") {
  host = document.createElement("div");
  host.innerHTML = `<div data-layered-card ${attributes} style="position:relative;width:300px;height:500px;overflow:clip">
    <div data-layer-view style="position:absolute;inset:0;overflow-y:auto;overscroll-behavior:none">
      <div data-layer-back tabindex="-1" style="position:sticky;top:0;height:100%"><button data-layer-close>Close</button></div>
      <div data-layer-card style="position:relative;margin-top:-200px;min-height:450px;background:#fff">
        <div data-layer-ring style="position:absolute;top:-54px;opacity:0"></div>
        <h2 data-layer-title style="position:sticky;top:50px;margin:0;height:40px"><button data-layer-trigger aria-expanded="false">Title</button></h2>
        <ul style="margin:0;padding:0;list-style:none">${Array.from({ length: 30 }, (_, i) => `<li style="height:50px">${i}</li>`).join("")}</ul>
      </div></div>
    <div data-layer-bar style="position:absolute;inset:0 0 auto;height:50px;pointer-events:none"></div></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-layered-card]")!;
  const seen: LayeredCardProgress[] = [];
  const layer = attachLayeredCard(root, { onProgress: (progress) => seen.push(progress), isSilent: true, ...options });
  detach = () => layer.destroy();
  const get = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const card = get("[data-layer-card]");
  const view = get("[data-layer-view]");
  /** The one number: scroll position, or how far the card is down. */
  const place = () => Math.round(view.scrollTop - new DOMMatrix(getComputedStyle(card).transform).f);
  return { root, layer, card, view, back: get("[data-layer-back]"), row: get("li"), title: get<HTMLButtonElement>("h2 button"), seen, place };
}
let time = 0;
const send = (target: EventTarget, type: string, y: number, step = 16, pointerType = "touch") => {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: 100,
    clientY: y,
    pointerId: 1,
    isPrimary: true,
    buttons: 1,
    pointerType,
  });
  Object.defineProperty(event, "timeStamp", { value: (time += step) });
  target.dispatchEvent(event);
};
/** A finger that moves by these steps, one per frame. Seven pixels first: the threshold is not part of the drag. */
const dragBy = (target: EventTarget, steps: number[], end: "pointerup" | "pointercancel" | "" = "pointerup", pause = 0) => {
  let y = 300;
  send(target, "pointerdown", y);
  send(window, "pointermove", (y += Math.sign(steps[0]!) * 7));
  for (const step of steps) send(window, "pointermove", (y += step));
  if (end) send(window, end, y, 1 + pause);
};
const turn = (target: EventTarget, deltaY: number, step = 16) => {
  const event = new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY });
  Object.defineProperty(event, "timeStamp", { value: (time += step) });
  target.dispatchEvent(event);
  return event.defaultPrevented;
};

describe("layered card", () => {
  it("opens and closes with the title, says so, and leaves no styles at rest", async () => {
    const { root, layer, card, title, seen, place } = mount();
    layer.toggle();
    await settled();
    expect(place()).toBe(250);
    expect(layer.position).toBe("full");
    expect(title.getAttribute("aria-expanded")).toBe("true");
    expect(root.hasAttribute("data-full")).toBe(true);
    expect(seen.at(-1)).toEqual({ progress: 1, pull: 0, reveal: 0 });
    layer.toggle();
    await settled();
    expect(place()).toBe(0);
    expect(title.getAttribute("aria-expanded")).toBe("false");
    expect(card.style.transform).toBe("");
    expect(root.hasAttribute("data-moving")).toBe(false);
  });

  it("turns round in flight without a stop", async () => {
    const { layer, place } = mount();
    layer.toggle();
    await sleep(150);
    const before = place();
    layer.toggle();
    await sleep(34);
    // Still on its way up: the speed was kept.
    expect(place()).toBeGreaterThan(before);
    await settled();
    expect(place()).toBe(0);
  });

  it("reports the position the browser's own scrolling reaches", async () => {
    const asked: string[] = [];
    const { layer, view } = mount({ onPositionChange: (next) => void asked.push(next) });
    view.scrollTop = 100;
    await sleep(60);
    expect(layer.position).toBe("rest");
    view.scrollTop = 600;
    await sleep(60);
    expect(layer.position).toBe("full");
    view.scrollTop = 0;
    await sleep(200);
    expect(asked).toEqual(["full", "rest"]);
  });

  it("goes on at the speed of the finger", async () => {
    const { row, place } = mount();
    dragBy(row, [20, 20, 10, -10, -25, -30, -30]);
    expect(place()).toBe(45);
    await sleep(50);
    expect(place()).toBeGreaterThan(75);
    await settled();
    // About a third of a second at 1.5 to 1.9 px per ms.
    expect(place()).toBeGreaterThan(200);
  });

  it("comes back from a slow or a cancelled pull, also with nothing to load", async () => {
    const { row, card, place } = mount();
    dragBy(row, [20, 20, 10], "pointerup", 200);
    await settled();
    expect(place()).toBe(0);
    dragBy(row, [60, 60, 60], "pointercancel");
    await settled();
    expect(place()).toBe(0);
    expect(card.style.transform).toBe("");
  });

  it("follows one to one up to the mark, loads there, and holds the card until the promise settles", async () => {
    let done = () => {};
    const { root, layer, row, seen, place } = mount({ onRefresh: () => new Promise<void>((resolve) => (done = resolve)) });
    dragBy(row, [40, 35], "");
    expect(place()).toBe(-75);
    expect(root.hasAttribute("data-armed")).toBe(false);
    send(window, "pointermove", 300 + 7 + 76);
    expect(seen.at(-1)!.pull).toBe(1);
    expect(root.hasAttribute("data-armed")).toBe(true);
    send(window, "pointermove", 300 + 7 + 200);
    expect(place()).toBeGreaterThan(-125);
    send(window, "pointerup", 300 + 7 + 200, 200);
    expect(layer.isRefreshing).toBe(true);
    await settled();
    expect(place()).toBe(-68);
    done();
    await settled();
    expect(layer.isRefreshing).toBe(false);
    expect(place()).toBe(0);
  });

  it("wheel: a scroll that arrives at the top stays a scroll, a new turn there pulls", async () => {
    let count = 0;
    const { row, view, place } = mount({ onRefresh: () => count++ });
    view.scrollTop = 60;
    expect(turn(row, -100, 1000)).toBe(false);
    view.scrollTop = 0;
    for (let i = 0; i < 6; i++) expect(turn(row, -100, 220)).toBe(false);
    await sleep(500);
    expect([place(), count]).toEqual([0, 0]);
    // Trackpad, not far enough.
    for (const delta of [10, 20, 20, 20]) expect(turn(row, -delta, delta === 10 ? 1000 : 16)).toBe(true);
    expect(place()).toBe(-31);
    await settled();
    expect([place(), count]).toEqual([0, 0]);
    // Notches of a mouse wheel.
    for (let i = 0; i < 3; i++) turn(row, -120, i ? 200 : 1000);
    await sleep(400);
    expect(count).toBe(1);
  });

  it("wheel: momentum that gets weaker ends the pull and is not a second one", async () => {
    let count = 0;
    const { row } = mount({ onRefresh: () => count++ });
    for (const [i, delta] of [20, 60, 80, 70, 60, 50, 38, 30, 20, 10, 5].entries()) turn(row, -delta, i ? 16 : 1000);
    await sleep(100);
    expect(count).toBe(1);
  });

  it("brings the layer to the front: the card goes away and out of reach, the focus moves on", async () => {
    const { root, layer, card, title, back, seen, place } = mount();
    title.focus();
    layer.go("back");
    expect(document.activeElement).toBe(root.querySelector("[data-layer-close]"));
    await settled();
    expect(place()).toBe(-244);
    expect(seen.at(-1)).toEqual({ progress: 0, pull: 0, reveal: 1 });
    expect(back.style.getPropertyValue("--layered-card-reveal")).toBe("1.0000");
    expect(root.hasAttribute("data-front")).toBe(true);
    expect([...card.children].every((child) => (child as HTMLElement).inert)).toBe(true);
    root.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await settled();
    expect(place()).toBe(0);
    expect(layer.position).toBe("rest");
    expect(root.hasAttribute("data-front")).toBe(false);
    expect(document.activeElement).toBe(title);
    expect([...card.children].some((child) => (child as HTMLElement).inert)).toBe(false);
  });

  it("folds to its title, which stays in reach", async () => {
    const { layer, card, place } = mount({}, 'data-away="fold"');
    layer.go("back", { isInstant: true });
    expect(place()).toBe(-160);
    expect([...card.children].map((child) => (child as HTMLElement).inert)).toEqual([true, false, true]);
    layer.toggle();
    await settled();
    expect(place()).toBe(0);
  });

  it("leaves alone what the app has made inert itself", async () => {
    const { layer, card } = mount();
    const [ring, title, list] = [...card.children] as HTMLElement[];
    list!.inert = true;
    layer.go("back");
    await settled();
    expect([ring, title, list].map((child) => child!.inert)).toEqual([true, true, true]);
    layer.go("rest");
    await settled();
    expect([ring, title, list].map((child) => child!.inert)).toEqual([false, false, true]);
  });

  it("knows its trigger from other buttons beside the title, and Close from one in the bar", async () => {
    const { layer, root, title } = mount();
    const edit = document.createElement("button");
    title.before(edit);
    const inBar = document.createElement("button");
    inBar.dataset.layerClose = "";
    const bar = root.querySelector("[data-layer-bar]")!;
    root.prepend(bar);
    bar.append(inBar);
    layer.go("full");
    await settled();
    expect([edit.getAttribute("aria-expanded"), title.getAttribute("aria-expanded")]).toEqual([null, "true"]);
    edit.focus();
    layer.go("back");
    expect(document.activeElement!.textContent).toBe("Close");
    await settled();
    layer.go("rest");
    expect(document.activeElement!.textContent).toBe("Title");
    expect(edit.hasAttribute("aria-expanded")).toBe(false);
  });

  it("goes to the front from halfway up, and a flick brings it back", async () => {
    const { layer, view, back, place } = mount();
    view.scrollTop = 120;
    await sleep(40);
    layer.go("back");
    await settled();
    expect(place()).toBe(-244);
    dragBy(back, [-10, -15, -15, -15]);
    await settled();
    expect(place()).toBe(0);
    expect(layer.position).toBe("rest");
  });

  it("in front the wheel lifts the card, and too little lets it sink again", async () => {
    const { layer, back, place } = mount();
    layer.go("back", { isInstant: true });
    expect(turn(back, 12, 1000)).toBe(true);
    turn(back, 12);
    expect(place()).toBe(-220);
    await settled();
    expect(place()).toBe(-244);
    for (let i = 0; i < 20; i++) turn(back, 14);
    await settled();
    expect(layer.position).toBe("rest");
  });

  it("asks before a person changes the position, and stays when refused", async () => {
    const { layer, back, place } = mount({ onPositionChange: (next) => next !== "rest" });
    layer.go("back", { isInstant: true });
    dragBy(back, [-15, -15, -15]);
    await settled();
    expect(layer.position).toBe("back");
    expect(place()).toBe(-244);
  });

  it("settles low or full", async () => {
    const { row, layer, place } = mount({ isSettling: true });
    dragBy(row, [10, 5, -10, -15, -20]);
    await settled();
    expect(place()).toBe(250);
    expect(layer.position).toBe("full");
  });

  it("starts where the markup says", async () => {
    const { layer, place } = mount({}, 'data-position="back"');
    expect(layer.position).toBe("back");
    expect(place()).toBe(-244);
  });

  it("keeps the layer in front when loading ends, and a reader where they are when it starts", async () => {
    let done = () => {};
    const { layer, row, view, place } = mount({ onRefresh: () => new Promise<void>((resolve) => (done = resolve)) });
    dragBy(row, [30, 30, 30], "pointerup", 100);
    await settled();
    layer.go("back");
    await settled();
    done();
    await sleep(60);
    await settled();
    expect(layer.position).toBe("back");
    expect(place()).toBe(-244);
    layer.toggle();
    await settled();
    layer.go("full");
    await settled();
    layer.setRefreshing(true);
    await settled();
    expect([layer.position, place()]).toEqual(["full", 250]);
    layer.toggle();
    await settled();
    expect(place()).toBe(0);
    layer.setRefreshing(false);
    await settled();
    expect([layer.position, view.scrollTop, place()]).toEqual(["rest", 0, 0]);
  });

  it("does not turn a scroll into a flight when the app answers the report", async () => {
    let layer: ReturnType<typeof attachLayeredCard> | undefined;
    const mounted = mount({ onPositionChange: (next) => void layer?.go(next) });
    layer = mounted.layer;
    mounted.view.scrollTop = 600;
    await sleep(80);
    expect(mounted.root.hasAttribute("data-moving")).toBe(false);
    expect(mounted.view.scrollTop).toBe(600);
  });

  it("reports the end of a flight, also of the swing at the top", async () => {
    const asked: string[] = [];
    const { layer, row, view, place } = mount({ onPositionChange: (next) => void asked.push(next) });
    dragBy(row, [10, 5, -10, -30, -40, -40, -40, -40]);
    await settled();
    expect(place()).toBeGreaterThanOrEqual(250);
    expect(layer.position).toBe("full");
    // The browser's momentum: large steps, one per frame, down to the top.
    for (let top = view.scrollTop; top > 0;) {
      view.scrollTop = top = Math.max(0, top - 40);
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    await sleep(60);
    await settled();
    expect(layer.position).toBe("rest");
    expect(asked).toEqual(["full", "rest"]);
  });

  it("comes back in spite of what is left of a turn of the wheel", async () => {
    const { layer, root, back, place } = mount();
    layer.go("back", { isInstant: true });
    turn(back, 12, 1000);
    turn(back, 12);
    root.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    for (let i = 0; i < 4; i++) {
      await sleep(16);
      turn(back, 4);
    }
    await sleep(200);
    await settled();
    expect([layer.position, place()]).toEqual(["rest", 0]);
  });

  it("in front leaves the wheel to a zoom and to what scrolls in the layer", async () => {
    const { layer, back, place } = mount();
    const box = document.createElement("div");
    box.style.cssText = "height:80px;overflow-y:auto";
    box.innerHTML = '<div style="height:300px"></div>';
    back.append(box);
    layer.go("back", { isInstant: true });
    expect(turn(box, 20, 1000)).toBe(false);
    box.scrollTop = 220;
    expect(turn(box, 20)).toBe(false);
    expect(place()).toBe(-244);
    expect(turn(box, 20, 1000)).toBe(true);
    const zoom = new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY: 20, ctrlKey: true });
    box.dispatchEvent(zoom);
    expect(zoom.defaultPrevented).toBe(false);
  });

  it("leaves the mouse to a text that can be selected", () => {
    const { row, place } = mount({ isSelectable: true });
    send(row, "pointerdown", 300, 16, "mouse");
    send(window, "pointermove", 340, 16, "mouse");
    send(window, "pointermove", 380, 16, "mouse");
    send(window, "pointerup", 380, 16, "mouse");
    expect(place()).toBe(0);
  });
});

describe.each(["Safari", "Chrome"])("a finger that scrolls the card up and comes back past the top (%s)", (browser) => {
  beforeEach(() => void vi.mocked(isIOS).mockReturnValue(browser === "Safari"));
  afterEach(() => void vi.mocked(isIOS).mockReset());

  it("pulls, loads, and leaves nothing behind", async () => {
    let loads = 0;
    const { root, view, row, place } = mount({ onRefresh: () => (loads++, sleep(60)) });
    const hand = finger(row, view);
    hand.to(300);
    expect(place()).toBe(100);
    hand.to(400);
    expect(place()).toBe(0);
    hand.to(440);
    expect(place()).toBe(-40);
    expect(view.scrollTop).toBe(0);
    hand.to(500);
    expect(root.hasAttribute("data-armed")).toBe(true);
    hand.up();
    expect(loads).toBe(1);
    expect(root.hasAttribute("data-armed")).toBe(false);
    await sleep(100);
    await settled();
    expect(place()).toBe(0);
    expect(root.hasAttribute("data-refreshing")).toBe(false);
    expect(view.style.overflowY).toBe("auto");
  });

  it("gives the scroll back when the finger returns, and does not load", async () => {
    let loads = 0;
    const { root, view, card, row, place } = mount({ onRefresh: () => void loads++ });
    const hand = finger(row, view);
    hand.to(340);
    hand.to(500);
    hand.to(300);
    expect(place()).toBe(100);
    expect(card.style.transform).toBe("");
    expect(root.hasAttribute("data-moving")).toBe(false);
    expect(root.hasAttribute("data-armed")).toBe(false);
    hand.up();
    await settled();
    expect(loads).toBe(0);
  });

  it("springs back when the finger is taken away", async () => {
    let loads = 0;
    const { view, row, place } = mount({ onRefresh: () => void loads++ });
    const hand = finger(row, view);
    hand.to(340);
    hand.to(500);
    expect(place()).toBeLessThan(-50);
    hand.up("touchcancel");
    await settled();
    expect(place()).toBe(0);
    expect(loads).toBe(0);
  });
});
