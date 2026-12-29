// `@rivetjs/cdk/card-deck` in Chromium: throwing by distance and by speed, coming back, the turn of the hand, the way back of an
// undone card, buttons.
import { afterEach, describe, expect, it } from "vitest";
import { attachCardDeck, type CardDeckOptions, type SwipeDirection } from "../card-deck/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void)[] = [];
afterEach(() => {
  detach.splice(0).forEach((stop) => stop());
  host?.remove();
});

function mount(options: Partial<CardDeckOptions> = {}) {
  host = document.createElement("div");
  host.style.cssText = "width:360px;overflow:clip;display:grid;justify-items:center";
  document.body.append(host);
  const deck = host;
  const log: string[] = [];
  const card = (key: string): HTMLElement => {
    const element = document.createElement("div");
    element.dataset.deckCard = "";
    element.dataset.key = key;
    element.tabIndex = -1;
    element.style.cssText = "grid-area:1/1;width:200px;height:240px";
    element.innerHTML = `<div data-deck-face style="height:100%;touch-action:pan-y"><b data-deck-mark="left" style="opacity:0"></b><b data-deck-mark="right" style="opacity:0"></b><button>${key}</button></div>`;
    return element;
  };
  const cards = ["a", "b", "c"].map(card);
  deck.append(...cards.reverse());
  const mark = () => {
    const [first] = ["a", "b", "c"].flatMap((key) => deck.querySelector<HTMLElement>(`[data-key="${key}"]:not([data-gone])`) ?? []);
    for (const each of deck.querySelectorAll("[data-deck-card]")) each.toggleAttribute("data-top", each === first);
  };
  mark();
  const find = (key: string) => deck.querySelector<HTMLElement>(`[data-key="${key}"]`);
  const control = attachCardDeck(deck, {
    onSwipe(key: string, direction: SwipeDirection) {
      log.push(`${key} ${direction}`);
      find(key)!.dataset.gone = direction;
      mark();
    },
    onLeft(key) {
      log.push(`${key} left`);
      find(key)?.remove();
    },
    ...options,
  });
  detach.push(() => control.destroy());
  const undo = (key: string) => {
    if (find(key)) find(key)!.removeAttribute("data-gone");
    else deck.append(card(key));
    mark();
  };
  const face = (key: string) => find(key)!.querySelector<HTMLElement>("[data-deck-face]")!;
  return { deck, control, log, find, face, undo };
}
type Point = [number, number];
const send = (target: EventTarget, type: string, [x, y]: Point) =>
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true, buttons: 1, pointerType: "touch" }),
  );
/** Moves in steps, `ms` between them, and waits before letting go when `rest` is given. */
async function drag(face: HTMLElement, dx: number, { from = 0.25, dy = 0, ms = 8, rest = 0, end = "pointerup" } = {}) {
  const box = face.getBoundingClientRect();
  const start: Point = [box.left + box.width / 2, box.top + box.height * from];
  const to = (part: number): Point => [start[0] + dx * part, start[1] + dy * part];
  send(face, "pointerdown", start);
  for (let i = 1; i <= 8; i++) {
    send(window, "pointermove", to(i / 8));
    await sleep(ms);
  }
  if (rest) await sleep(rest);
  if (end) send(window, end, to(1));
}
const turnOf = (face: HTMLElement) => {
  const { a, b } = new DOMMatrix(getComputedStyle(face).transform);
  return (Math.atan2(b, a) * 180) / Math.PI;
};
const xOf = (face: HTMLElement) => new DOMMatrix(getComputedStyle(face).transform).e;

describe("card deck", () => {
  it("throws a card that was pulled far enough, then the next one is on top", async () => {
    const { log, face, find } = mount();
    await drag(face("a"), 170, { rest: 120 });
    expect(log).toEqual(["a right"]);
    expect(find("b")!.hasAttribute("data-top")).toBe(true);
    await sleep(1600);
    expect(log).toEqual(["a right", "a left"]);
    expect(find("a")).toBeNull();
  });

  it("throws a short quick flick, and keeps a card that was pulled slowly", async () => {
    const { log, face } = mount();
    await drag(face("a"), -70, { rest: 150 });
    expect(log).toEqual([]);
    await sleep(700);
    expect(xOf(face("a"))).toBe(0);
    await drag(face("a"), -70, { ms: 4 });
    expect(log).toEqual(["a left"]);
  });

  it("turns with the hand and shows the mark of its side", async () => {
    const { face, control } = mount();
    await drag(face("a"), 88, { end: "" });
    expect(turnOf(face("a"))).toBeGreaterThan(3);
    const [left, right] = [...face("a").querySelectorAll<HTMLElement>("[data-deck-mark]")];
    expect(Number(right!.style.opacity)).toBeGreaterThan(0.7);
    expect(Number(left!.style.opacity)).toBe(0);
    control.cancel();
    await sleep(700);
    expect(xOf(face("a"))).toBe(0);
    expect(face("a").hasAttribute("data-swiping")).toBe(false);
    await drag(face("a"), 88, { from: 0.8, end: "" });
    expect(turnOf(face("a"))).toBeLessThan(-3);
  });

  it("comes back when the call comes in, and leaves the page its scrolling", async () => {
    const { log, face } = mount();
    await drag(face("a"), 170, { end: "pointercancel" });
    await sleep(700);
    expect(log).toEqual([]);
    expect(xOf(face("a"))).toBe(0);
    await drag(face("a"), 20, { dy: 200 });
    expect(log).toEqual([]);
    expect(xOf(face("a"))).toBe(0);
  });

  it("brings a card back from where it is, or from the side it went to", async () => {
    const { log, face, control, undo, find } = mount();
    control.swipe("right");
    await sleep(160);
    const there = xOf(face("a"));
    expect(there).toBeGreaterThan(30);
    undo("a");
    await sleep(20);
    expect(Math.abs(xOf(face("a")) - there)).toBeLessThan(60);
    await sleep(1200);
    expect(xOf(face("a"))).toBe(0);
    expect(log).toEqual(["a right"]);
    control.swipe("left");
    await sleep(1600);
    expect(find("a")).toBeNull();
    undo("a");
    await sleep(20);
    expect(xOf(face("a"))).toBeLessThan(-200);
    await sleep(1200);
    expect(xOf(face("a"))).toBe(0);
  });

  it("throws several cards one after another and does not click what is on them", async () => {
    const { log, face, deck, control } = mount();
    let clicks = 0;
    deck.addEventListener("click", () => clicks++);
    await drag(face("a"), 170);
    face("a")
      .querySelector("button")!
      .dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
    expect(clicks).toBe(0);
    control.swipe("left");
    control.swipe("right");
    control.swipe("right");
    expect(log).toEqual(["a right", "b left", "c right"]);
    expect(deck.style.minHeight).toBe("240px");
  });

  it("does nothing when disabled", async () => {
    const { log, face, control } = mount({ isDisabled: true });
    await drag(face("a"), 170);
    control.swipe("left");
    expect(log).toEqual([]);
    expect(xOf(face("a"))).toBe(0);
  });

  it("comes back when the app keeps the card", async () => {
    const { log, face, control } = mount({ onSwipe: () => {}, onLeft: () => {} });
    control.swipe("right");
    await sleep(2600);
    expect(log).toEqual([]);
    expect(xOf(face("a"))).toBeCloseTo(0, 0);
    expect(getComputedStyle(face("a")).opacity).toBe("1");
  });

  it("hands the focus to the next card, also when the browser has dropped it", async () => {
    const { find, control } = mount();
    find("a")!.querySelector("button")!.focus();
    control.swipe("right");
    await sleep(1600);
    expect(document.activeElement).toBe(find("b"));
  });

  it("throws a card whose content the app has made again", async () => {
    const { log, face, find } = mount();
    // The deck knows this face already.
    await drag(face("a"), 40, { rest: 150 });
    await sleep(700);
    find("a")!.innerHTML = '<div data-deck-face style="height:100%;touch-action:pan-y"><b data-deck-mark="right" style="opacity:0"></b>new price</div>';
    await drag(face("a"), 88, { end: "" });
    expect(xOf(face("a"))).toBeGreaterThan(70);
    expect(Number(face("a").querySelector<HTMLElement>("[data-deck-mark]")!.style.opacity)).toBeGreaterThan(0.7);
    send(window, "pointercancel", [0, 0]);
    await sleep(700);
    await drag(face("a"), 170, { rest: 120 });
    expect(log).toEqual(["a right"]);
  });

  it("throws a card without a face of its own: its first child", async () => {
    const { log, find } = mount();
    find("a")!.innerHTML = '<div style="height:100%;touch-action:pan-y">plain</div>';
    await drag(find("a")!.firstElementChild as HTMLElement, 170, { rest: 120 });
    expect(log).toEqual(["a right"]);
  });

  it("tells how far the card is, from -1 to 1", async () => {
    const said: [number, string][] = [];
    const { face, find } = mount({ onProgress: (progress, key) => said.push([progress, key]) });
    await drag(face("a"), -60, { end: "" });
    expect(said.at(-1)![0]).toBeCloseTo(-0.4, 0);
    expect(said.at(-1)![1]).toBe("a");
    expect(Number(find("a")!.style.getPropertyValue("--card-deck-progress"))).toBeCloseTo(said.at(-1)![0], 2);
    send(window, "pointercancel", [0, 0]);
    await sleep(900);
    expect(said.at(-1)![0]).toBe(0);
    await drag(face("a"), 170, { rest: 120 });
    expect(said.at(-1)).toEqual([1, "a"]);
  });
});
