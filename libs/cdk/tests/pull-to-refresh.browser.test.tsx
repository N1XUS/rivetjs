// `@rivetjs/cdk/pull-to-refresh` in Chromium: where a pull may start, the mark and its slack, the wait for the promise, new rows that
// take the place of the indicator, controlled use, and what the page keeps.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isIOS } from "../platform/index.ts";
import { attachPullToRefresh, type PullToRefreshOptions } from "../pull-to-refresh/index.tsx";
import { finger } from "./scrolling-finger.ts";

vi.mock("../platform/index.ts", { spy: true });

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  detach = undefined;
  host?.remove();
  scrollTo(0, 0);
});

/** `outer`: the scroll container is around the root. `page`: there is none. */
function mount(options: PullToRefreshOptions = {}, where: "root" | "outer" | "page" = "root") {
  host = document.createElement("div");
  const scroll = "height:300px;overflow-y:auto";
  host.style.cssText = where === "outer" ? scroll : "";
  host.innerHTML = `<div data-pull-to-refresh style="position:relative;${where === "root" ? scroll : "overflow:clip"}">
    <div data-pull-indicator style="position:absolute;top:16px;height:28px;opacity:0"></div>
    <div data-pull-content><ul style="margin:0;padding:0;list-style:none">${Array.from({ length: 40 }, (_, i) => `<li style="height:50px">${i}</li>`).join("")}</ul></div></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-pull-to-refresh]")!;
  const pull = attachPullToRefresh(root, options);
  detach = () => pull.destroy();
  const scroller = where === "root" ? root : where === "outer" ? host : document.scrollingElement!;
  return {
    root,
    pull,
    scroller,
    content: root.querySelector<HTMLElement>("[data-pull-content]")!,
    indicator: root.querySelector<HTMLElement>("[data-pull-indicator]")!,
  };
}
let time = 0;
const send = (target: EventTarget, type: string, y: number, x = 100) => {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    pointerId: 1,
    isPrimary: true,
    buttons: 1,
    pointerType: "touch",
  });
  Object.defineProperty(event, "timeStamp", { value: (time += 40) });
  target.dispatchEvent(event);
};
/** The list has moved by `distance * 0.6` afterwards. */
const pullBy = (target: EventTarget, distance: number, end: "pointerup" | "pointercancel" | "" = "pointerup") => {
  send(target, "pointerdown", 100);
  send(window, "pointermove", 107);
  for (let i = 1; i <= 4; i++) send(window, "pointermove", 107 + (distance * i) / 4);
  if (end) send(window, end, 107 + distance);
};
const yOf = (element: Element) => Math.round(new DOMMatrix(getComputedStyle(element).transform).f);
const progressOf = (indicator: HTMLElement) => Number(indicator.style.getPropertyValue("--pull-progress"));

/** A touch the way the browser reports it; says whether the page was kept from scrolling. */
const touchBy = (target: Element, dy: number): boolean => {
  const touch = (y: number) => new Touch({ identifier: 1, target, clientX: 100, clientY: y });
  target.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, cancelable: true, touches: [touch(100)] }));
  const move = new TouchEvent("touchmove", { bubbles: true, cancelable: true, touches: [touch(100 + dy)] });
  target.dispatchEvent(move);
  return move.defaultPrevented;
};

describe("pull to refresh", () => {
  it("arms exactly where the progress is full, and lets go with some slack", () => {
    const { root, content, indicator } = mount();
    const row = content.querySelector("li")!;
    pullBy(row, 92, "");
    expect(progressOf(indicator)).toBeLessThan(1);
    expect(root.hasAttribute("data-armed")).toBe(false);
    send(window, "pointermove", 107 + 93.4);
    expect(progressOf(indicator)).toBeCloseTo(1, 2);
    expect(root.hasAttribute("data-armed")).toBe(true);
    send(window, "pointermove", 107 + 80);
    expect(root.hasAttribute("data-armed")).toBe(true);
    send(window, "pointermove", 107 + 70);
    expect(root.hasAttribute("data-armed")).toBe(false);
    send(window, "pointerup", 107 + 70);
  });

  it("waits for the promise, then goes back and leaves nothing behind", async () => {
    let done = () => {};
    const seen: boolean[] = [];
    let count = 0;
    const { root, pull, content, indicator } = mount({
      onRefresh: () => (count++, new Promise<void>((resolve) => (done = resolve))),
      onRefreshingChange: (isOn) => seen.push(isOn),
    });
    pullBy(content.querySelector("li")!, 130);
    expect(pull.isRefreshing).toBe(true);
    await sleep(600);
    expect(yOf(content)).toBe(60);
    expect(getComputedStyle(indicator).opacity).toBe("1");
    pull.refresh();
    expect(count).toBe(1);
    done();
    await sleep(700);
    expect(seen).toEqual([true, false]);
    expect(root.hasAttribute("data-refreshing")).toBe(false);
    expect(root.hasAttribute("data-pulling")).toBe(false);
    expect(content.style.transform).toBe("");
    expect(progressOf(indicator)).toBe(0);
  });

  it("says when letting go loads, and that it is over once loading has begun", () => {
    const log: string[] = [];
    const { content } = mount({
      isSilent: true,
      onArmedChange: (isOn) => log.push(isOn ? "armed" : "not armed"),
      onRefreshingChange: (isOn) => log.push(isOn ? "loads" : "loaded"),
      onRefresh: () => new Promise(() => {}),
    });
    const row = content.querySelector("li")!;
    pullBy(row, 60);
    expect(log).toEqual([]);
    pullBy(row, 130, "pointercancel");
    expect(log).toEqual(["armed", "not armed"]);
    pullBy(row, 130);
    expect(log.slice(2)).toEqual(["armed", "loads", "not armed"]);
  });

  it("does nothing on a short pull, a cancelled one or when disabled", async () => {
    let count = 0;
    const options: PullToRefreshOptions = { onRefresh: () => count++ };
    const { content } = mount(options);
    const row = content.querySelector("li")!;
    pullBy(row, 60);
    pullBy(row, 160, "pointercancel");
    options.isDisabled = true;
    pullBy(row, 160);
    await sleep(500);
    expect(count).toBe(0);
    expect(content.style.transform).toBe("");
  });

  it("goes on from where it is when it is caught on its way back", async () => {
    const { content } = mount();
    const row = content.querySelector("li")!;
    pullBy(row, 80);
    await sleep(40);
    // Right after a frame, or what it goes back until the next one counts as a jump on a slow machine.
    await new Promise(requestAnimationFrame);
    const before = yOf(content);
    expect(before).toBeGreaterThan(5);
    send(row, "pointerdown", 100);
    send(window, "pointermove", 107);
    expect(Math.abs(yOf(content) - before)).toBeLessThan(12);
    send(window, "pointerup", 107);
  });

  for (const where of ["root", "outer", "page"] as const)
    it(`starts at the top only: ${where}`, () => {
      const { root, content, scroller } = mount({}, where);
      const row = content.querySelector("li")!;
      scroller.scrollTop = 40;
      send(row, "pointerdown", 100);
      // The list reaches its top under the same finger: no pull jumps in.
      scroller.scrollTop = 0;
      send(window, "pointermove", 160);
      send(window, "pointermove", 220);
      expect(root.hasAttribute("data-pulling")).toBe(false);
      send(window, "pointerup", 220);
      pullBy(row, 40, "");
      expect(yOf(content)).toBe(24);
      send(window, "pointerup", 147);
    });

  it("leaves going up to the page, also when the finger turns around", () => {
    const { root, content } = mount();
    const row = content.querySelector("li")!;
    send(row, "pointerdown", 100);
    expect(touchBy(row, -12)).toBe(false);
    send(window, "pointermove", 88);
    send(window, "pointermove", 180);
    expect(root.hasAttribute("data-pulling")).toBe(false);
    send(window, "pointerup", 180);
    send(row, "pointerdown", 100);
    expect(touchBy(row, 4)).toBe(true);
    send(window, "pointerup", 100);
  });

  it("lets a scrolled list inside go first", () => {
    const { root, content } = mount();
    const inner = document.createElement("div");
    inner.style.cssText = "height:80px;overflow-y:auto";
    inner.innerHTML = `<div style="height:400px"></div>`;
    content.prepend(inner);
    inner.scrollTop = 30;
    pullBy(inner.firstElementChild!, 80);
    expect(root.hasAttribute("data-pulling")).toBe(false);
  });

  it.each([false, true])("puts new rows where the indicator was: the old rows do not jump (all rows built again: %s)", async (isRebuilt) => {
    let add = () => {};
    const { content } = mount({ onRefresh: () => new Promise<void>((resolve) => (add = resolve)) });
    const list = content.querySelector("ul")!;
    let old = list.firstElementChild!;
    pullBy(old, 130);
    await sleep(600);
    const before = old.getBoundingClientRect().top;
    if (isRebuilt) list.innerHTML = `<li style="height:50px">new</li>${list.innerHTML}`;
    else list.insertAdjacentHTML("afterbegin", `<li style="height:50px">new</li>`);
    old = list.children[1]!;
    add();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(Math.abs(old.getBoundingClientRect().top - before)).toBeLessThan(6);
    await sleep(700);
    expect(Math.round(old.getBoundingClientRect().top - before)).toBe(-10);
  });

  it("follows the state of the app", async () => {
    const options: PullToRefreshOptions = { isRefreshing: false, onRefresh: () => void (options.isRefreshing = true) };
    const { pull, content } = mount(options);
    pullBy(content.querySelector("li")!, 130);
    await sleep(500);
    expect(pull.isRefreshing).toBe(true);
    options.isRefreshing = false;
    pull.setRefreshing(false);
    expect(pull.isRefreshing).toBe(false);
    pull.setRefreshing(true);
    await sleep(500);
    expect(yOf(content)).toBe(60);
  });

  it("goes back when loading fails, and does not hide the failure", async () => {
    const reasons: unknown[] = [];
    const caught = (event: PromiseRejectionEvent) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      reasons.push(event.reason);
    };
    addEventListener("unhandledrejection", caught, { capture: true });
    const { pull } = mount({ onRefresh: () => Promise.reject("offline") });
    pull.refresh();
    await sleep(100);
    removeEventListener("unhandledrejection", caught, { capture: true });
    expect(pull.isRefreshing).toBe(false);
    expect(reasons).toEqual(["offline"]);
  });
});

describe.each(["Safari", "Chrome"])("a finger that scrolls to the top and goes on (%s)", (browser) => {
  beforeEach(() => void vi.mocked(isIOS).mockReturnValue(browser === "Safari"));
  afterEach(() => void vi.mocked(isIOS).mockReset());

  it.each(["root", "outer", "page"] as const)("pulls, up first and then down (%s)", async (where) => {
    let loads = 0;
    const { root, content, scroller, indicator } = mount({ onRefresh: () => (loads++, sleep(60)) }, where);
    const hand = finger(content.querySelector("li")!, scroller);
    hand.to(300);
    expect(scroller.scrollTop).toBe(100);
    hand.to(400);
    expect(scroller.scrollTop).toBe(0);
    expect(yOf(content)).toBe(0);
    hand.to(450);
    expect(yOf(content)).toBe(30);
    hand.to(500);
    expect(progressOf(indicator)).toBeGreaterThanOrEqual(1);
    expect(root.hasAttribute("data-armed")).toBe(true);
    hand.up();
    expect(loads).toBe(1);
    expect(root.hasAttribute("data-refreshing")).toBe(true);
    await sleep(900);
    expect(content.style.transform).toBe("");
  });

  it("pulls when it landed on a list that was scrolled already", () => {
    let loads = 0;
    const { content, scroller } = mount({ onRefresh: () => void loads++ });
    scroller.scrollTop = 60;
    const hand = finger(content.querySelectorAll("li")[3]!, scroller, 200);
    hand.to(250);
    expect(yOf(content)).toBe(0);
    hand.to(360);
    expect(yOf(content)).toBeGreaterThan(50);
    hand.up();
    expect(loads).toBe(1);
  });

  it("gives the list back when it returns, without loading, and can pull again", () => {
    let loads = 0;
    const { root, content, scroller } = mount({ onRefresh: () => void loads++ });
    const hand = finger(content.querySelector("li")!, scroller);
    hand.to(340);
    hand.to(500);
    hand.to(420);
    expect(scroller.scrollTop).toBe(0);
    expect(yOf(content)).toBe(12);
    hand.to(300);
    expect(scroller.scrollTop).toBe(100);
    expect((scroller as HTMLElement).style.overflowY).toBe("auto");
    expect(content.style.transform).toBe("");
    expect(root.hasAttribute("data-pulling")).toBe(false);
    expect(root.hasAttribute("data-armed")).toBe(false);
    hand.to(440);
    expect(yOf(content)).toBe(24);
    hand.up();
    expect(loads).toBe(0);
  });

  it("has no rubber band of the browser on the way to the top, and leaves the style as it was", () => {
    const { content, scroller } = mount();
    const { style } = scroller as HTMLElement;
    style.overscrollBehaviorY = "contain";
    const hand = finger(content.querySelector("li")!, scroller);
    hand.to(200);
    expect(style.overscrollBehaviorY).toBe("contain");
    hand.to(260);
    expect(style.overscrollBehaviorY).toBe("none");
    hand.to(240);
    expect(style.overscrollBehaviorY).toBe("contain");
    hand.to(450);
    hand.up();
    expect(style.overscrollBehaviorY).toBe("contain");
  });

  // Switched off while it is stretched, Safari's rubber band stays where it is: a page that is too short to scroll would hang there.
  it("leaves the rubber band at the lower end until the list is back in its place", () => {
    const { root, content } = mount();
    const row = content.querySelector("li")!;
    const end = root.scrollHeight - root.clientHeight;
    let top = end + 40;
    Object.defineProperty(root, "scrollTop", { configurable: true, get: () => top, set: () => {} });
    const hand = finger(row, root);
    hand.to(420);
    expect(root.style.overscrollBehaviorY).toBe("");
    top = end - 5;
    hand.to(440);
    expect(root.style.overscrollBehaviorY).toBe("none");
    hand.up();
  });

  it("does not load when the system takes the finger or a second one lands", async () => {
    for (const end of ["touchcancel", "second"] as const) {
      let loads = 0;
      const { root, content, scroller } = mount({ onRefresh: () => void loads++ });
      const hand = finger(content.querySelector("li")!, scroller);
      hand.to(340);
      hand.to(520);
      expect(root.hasAttribute("data-armed")).toBe(true);
      if (end === "second") hand.second();
      else hand.up(end);
      hand.up();
      expect(loads).toBe(0);
      await sleep(700);
      expect(content.style.transform).toBe("");
      detach?.();
      host?.remove();
    }
  });

  it("leaves a list alone that loads or is off", () => {
    const { content, scroller } = mount({ isDisabled: true });
    const hand = finger(content.querySelector("li")!, scroller);
    hand.to(340);
    hand.to(500);
    expect(yOf(content)).toBe(0);
    hand.up();
  });
});
