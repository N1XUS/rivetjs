// `@rivetjs/cdk/gestures` in Chromium: springs as keyframes (interrupt, speed carried over, rest), axis lock, second finger,
// cancel, swallowed clicks, a replayed press, hold (tremble, abandon, slide on, system menu).
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  animateAfter,
  attachDrag,
  attachHold,
  endGlide,
  glide,
  moveFocus,
  resist,
  springCurve,
  springSamples,
  springValue,
  type DragEnd,
} from "../gestures/index.tsx";
import { render } from "@rivetjs/runtime/dom";
import { Button } from "../button/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const boxes: HTMLElement[] = [];
const box = (): HTMLElement => {
  const element = document.createElement("div");
  element.style.cssText = "width:200px;height:100px";
  document.body.append(element);
  boxes.push(element);
  return element;
};
afterEach(() => boxes.splice(0).forEach((element) => element.remove()));

const send = (target: EventTarget, type: string, x: number, y: number, init: PointerEventInit = {}) => {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    pointerId: 1,
    isPrimary: true,
    button: 0,
    buttons: 1,
    pointerType: "touch",
    ...init,
  });
  target.dispatchEvent(event);
  return event;
};
const xOf = (element: HTMLElement) => new DOMMatrix(getComputedStyle(element).transform).e;

describe("animateAfter", () => {
  it("shows what an animation with a delay shows, without one", () => {
    const [mine, own] = [box(), box()];
    const frames = [{ opacity: 0 }, { opacity: 0.9, offset: 0.3 }, { opacity: 1 }];
    const after = animateAfter(mine, 100, frames, { duration: 200, easing: "ease-out" });
    const late = own.animate(
      frames.map((frame) => ({ ...frame, easing: "ease-out" })),
      { duration: 200, delay: 100, fill: "backwards" },
    );
    expect(after.effect!.getComputedTiming()).toMatchObject({ delay: 0, duration: 300 });
    for (const at of [0, 60, 100, 130, 160, 240, 299]) {
      after.currentTime = late.currentTime = at;
      expect(Number(getComputedStyle(mine).opacity), `${at} ms`).toBeCloseTo(Number(getComputedStyle(own).opacity), 3);
    }
  });
  it("plays at once without a wait", () => {
    const element = box();
    const animation = animateAfter(element, 0, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    animation.currentTime = 100;
    expect(Number(getComputedStyle(element).opacity)).toBeCloseTo(0.5, 2);
    expect((animation.effect as KeyframeEffect).getKeyframes()).toHaveLength(2);
  });
});

describe("springs", () => {
  it("ends exactly on the target and swings past it with little damping", () => {
    const soft = springSamples(0, 100, { stiffness: 300, damping: 12 });
    expect(soft.at(-1)).toBe(100);
    expect(Math.max(...soft)).toBeGreaterThan(110);
    expect(Math.max(...springSamples(0, 100, { stiffness: 300, damping: 40 }))).toBeLessThan(100.5);
    expect(springCurve()[0]).toBe(0);
    expect(springCurve().at(-1)).toBe(1);
  });

  it("plays keyframes, can be caught in flight, and keeps its speed", async () => {
    const element = box();
    const drawn: number[] = [];
    const x = springValue(0, { pose: (n) => [[element, { transform: `translateX(${n}px)` }]], draw: (n) => drawn.push(n) });
    x.set(20);
    expect(xOf(element)).toBe(20);
    let rests = 0;
    x.to(200, { onRest: () => rests++ });
    expect(element.getAnimations()).toHaveLength(1);
    await sleep(100);
    const speed = x.velocity();
    expect(speed).toBeGreaterThan(100);
    x.stop();
    expect(element.getAnimations()).toHaveLength(0);
    const caught = x.get();
    expect(caught).toBeGreaterThan(30);
    expect(caught).toBeLessThan(200);
    expect(xOf(element)).toBeCloseTo(caught, 0);
    x.to(0, { velocity: speed });
    expect(x.at(16)).toBeGreaterThan(caught);
    await sleep(900);
    expect(x.isMoving).toBe(false);
    expect(xOf(element)).toBe(0);
    expect(drawn.at(-1)).toBe(0);
    expect(rests).toBe(0);
  });

  it("is caught at the place of the next picture, where keyframes play on; what a script draws, where it is", async () => {
    const element = box();
    const start = performance.now();
    let now = start;
    const clock = vi.spyOn(performance, "now").mockImplementation(() => now);
    try {
      const samples = [0, 10, 20, 30, 40, 50];
      const shown = springValue(0, { pose: (n) => [[element, { transform: `translateX(${n}px)` }]] });
      const drawn = springValue(0, { draw: () => {} });
      for (const value of [shown, drawn]) value.to(50, { samples });
      now = start + 2000 / 60;
      expect(drawn.get()).toBeCloseTo(20, 0);
      drawn.stop();
      expect(drawn.get()).toBeCloseTo(20, 0);
      // Keyframes begin with the next picture, however long that takes.
      expect(shown.get()).toBe(0);
      const [flight] = element.getAnimations();
      await flight!.ready;
      now = Number(flight!.startTime) + 2000 / 60;
      expect(shown.get()).toBeCloseTo(30, 0);
      shown.stop();
      expect(shown.get()).toBeCloseTo(30, 0);
      expect(xOf(element)).toBeCloseTo(30, 0);
    } finally {
      clock.mockRestore();
    }
  });

  it("plays samples of its own and ends on the target", async () => {
    const element = box();
    const x = springValue(0, { pose: (n) => [[element, { transform: `translateX(${n}px)` }]] });
    // A tenth of a second: straight to 100, then back to 60.
    x.to(60, { samples: [0, 50, 100, 90, 80, 70, 60] });
    // It runs already, so it is a little further than the sample.
    expect(x.at(1000 / 60)).toBeGreaterThan(45);
    expect(x.at(1500 / 60)).toBeGreaterThan(70);
    await sleep(200);
    expect(x.isMoving).toBe(false);
    expect(xOf(element)).toBe(60);
  });

  it("resists more the further it goes", () => {
    expect(resist(10, 60)).toBeGreaterThan(4);
    expect(resist(1000, 60)).toBeLessThan(60);
    expect(resist(-50, 60)).toBe(-resist(50, 60));
  });
});

describe("glide", () => {
  const topOf = (element: HTMLElement) => element.getBoundingClientRect().top;

  it("lets the others slide to their new places, also when the change is turned around", async () => {
    const [row, next] = [box(), box()];
    const place = topOf(next);
    glide([next], () => (row.style.display = "none"));
    // The page is laid out anew already; the row is still where it was.
    expect(next.offsetTop).toBeLessThan(place - 90);
    expect(topOf(next)).toBeCloseTo(place, 0);
    await sleep(80);
    const halfway = topOf(next);
    expect(halfway).toBeLessThan(place - 5);
    expect(halfway).toBeGreaterThan(place - 95);
    glide([next], () => (row.style.display = ""));
    expect(Math.abs(topOf(next) - halfway)).toBeLessThan(12);
    await sleep(700);
    expect(topOf(next)).toBeCloseTo(place, 0);
    expect(next.style.transform).toBe("");
  });

  it("takes what comes after the list along, from where it is", async () => {
    const [list, footer] = [box(), box()];
    list.style.cssText = "margin-bottom:10px";
    const rows = [0, 1].map(() => {
      const row = document.createElement("div");
      row.style.height = "60px";
      list.append(row);
      return row;
    });
    const place = topOf(footer);
    glide([rows[1]!], () => (rows[0]!.style.display = "none"), { list });
    expect(topOf(footer)).toBeCloseTo(place, 0);
    await sleep(80);
    // Right after a frame was drawn: what is seen and where the spring is are the same place, also on a slow machine.
    await new Promise(requestAnimationFrame);
    const halfway = topOf(footer);
    expect(halfway).toBeLessThan(place - 5);
    expect(halfway).toBeGreaterThan(place - 58);
    glide([rows[1]!], () => (rows[0]!.style.display = ""), { list });
    expect(Math.abs(topOf(footer) - halfway)).toBeLessThan(12);
    await sleep(800);
    expect(topOf(footer)).toBeCloseTo(place, 0);
    expect(list.style.marginBottom).toBe("10px");
  });

  it("can be ended at once", () => {
    const [row, next] = [box(), box()];
    const place = topOf(next);
    glide([next], () => (row.style.display = "none"));
    endGlide([next]);
    expect(topOf(next)).toBeCloseTo(place - 100, 0);
  });
});

describe("drag", () => {
  const attach = (element: HTMLElement) => {
    const log = { moves: [] as number[], ends: [] as DragEnd[], taps: 0 };
    const gesture = attachDrag(element, { axis: "x", onMove: ({ x }) => log.moves.push(x), onEnd: (end) => log.ends.push(end), onTap: () => log.taps++ });
    return { log, gesture };
  };

  it("starts along its axis, without a jump, and leaves the other axis alone", () => {
    const element = box();
    const { log } = attach(element);
    send(element, "pointerdown", 50, 50);
    send(window, "pointermove", 52, 70);
    send(window, "pointermove", 90, 70);
    expect(log.moves).toEqual([]);
    send(window, "pointerup", 90, 70);
    send(element, "pointerdown", 50, 50);
    send(window, "pointermove", 60, 52);
    send(window, "pointermove", 80, 90);
    expect(log.moves).toEqual([0, 20]);
    send(window, "pointerup", 80, 90);
    expect(log.ends).toHaveLength(1);
    expect(log.ends[0]).toMatchObject({ x: 20, isCancelled: false });
  });

  it("ignores a second finger and goes back when the system takes the pointer", () => {
    const element = box();
    const { log } = attach(element);
    send(element, "pointerdown", 50, 50);
    send(element, "pointerdown", 150, 50, { pointerId: 2, isPrimary: false });
    send(window, "pointermove", 70, 50);
    send(window, "pointermove", 190, 50, { pointerId: 2, isPrimary: false });
    expect(log.moves).toEqual([0]);
    send(window, "pointercancel", 70, 50);
    expect(log.ends).toEqual([{ x: 0, y: 0, vx: 0, vy: 0, isCancelled: true }]);
  });

  it("swallows the click after a drag, not the next one and not a key press", () => {
    const element = box();
    attach(element);
    let clicks = 0;
    element.addEventListener("click", () => clicks++);
    const click = (detail: number) => element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail }));
    send(element, "pointerdown", 50, 50);
    send(window, "pointermove", 80, 50);
    send(window, "pointerup", 80, 50);
    click(0);
    expect(clicks).toBe(1);
    click(1);
    expect(clicks).toBe(1);
    click(1);
    expect(clicks).toBe(2);
  });

  it("takes a press that began before it was attached, once", () => {
    const element = box();
    const event = send(element, "pointerdown", 50, 50);
    const { log, gesture } = attach(element);
    gesture.press(event);
    send(window, "pointermove", 70, 50);
    gesture.press(event);
    send(window, "pointermove", 80, 50);
    expect(log.moves).toEqual([0, 10]);
    gesture.destroy();
    expect(log.ends[0]?.isCancelled).toBe(true);
    send(element, "pointerdown", 50, 50);
    send(window, "pointerup", 50, 50);
    expect(log.taps).toBe(0);
  });
});

describe("drag, one direction", () => {
  it("leaves a refused direction to the page and takes the other one", () => {
    const element = box();
    const moves: number[] = [];
    attachDrag(element, { axis: "y", canDrag: (_, dy) => dy > 0, onMove: ({ y }) => moves.push(y) });
    const touch = (type: string, y: number): TouchEvent => {
      const at = new Touch({ identifier: 1, target: element, clientX: 50, clientY: y });
      const event = new TouchEvent(type, { bubbles: true, cancelable: true, touches: [at], changedTouches: [at] });
      element.dispatchEvent(event);
      return event;
    };
    send(element, "pointerdown", 50, 50);
    touch("touchstart", 50);
    expect(touch("touchmove", 40).defaultPrevented).toBe(false);
    send(window, "pointermove", 50, 30);
    send(window, "pointermove", 50, 90);
    send(window, "pointerup", 50, 90);
    expect(moves).toEqual([]);
    send(element, "pointerdown", 50, 50);
    touch("touchstart", 50);
    expect(touch("touchmove", 60).defaultPrevented).toBe(true);
    send(window, "pointermove", 50, 60);
    send(window, "pointermove", 50, 75);
    expect(moves).toEqual([0, 15]);
    send(window, "pointerup", 50, 75);
  });
});

describe("hold", () => {
  it("holds a resting finger that trembles, then follows it", async () => {
    const element = box();
    const log: string[] = [];
    attachHold(element, {
      delay: 60,
      onHold: () => log.push("hold"),
      onMove: (_, hasMoved) => log.push(`move ${hasMoved}`),
      onEnd: (_, { hasMoved, isCancelled }) => log.push(`end ${hasMoved} ${isCancelled}`),
      onAbandon: () => log.push("abandon"),
    });
    send(element, "pointerdown", 50, 50);
    send(window, "pointermove", 53, 52);
    const menu = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    element.dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(true);
    await sleep(100);
    send(window, "pointermove", 54, 52);
    send(window, "pointermove", 90, 52);
    send(window, "pointerup", 90, 52);
    expect(log).toEqual(["hold", "move false", "move true", "end true false"]);
    log.length = 0;
    send(element, "pointerdown", 50, 50);
    send(window, "pointermove", 50, 80);
    await sleep(100);
    expect(log).toEqual(["abandon"]);
  });
});

describe("moveFocus", () => {
  it("asks for no ring after a pointer and leaves it to the browser after a key", () => {
    const button = document.createElement("button");
    document.body.append(button);
    const focus = vi.spyOn(button, "focus");
    moveFocus(button);
    button.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    moveFocus(button);
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true, focusVisible: false });
    button.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Enter" }));
    moveFocus(button);
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(button);
    button.remove();
  });
});

it("drag: a cdk Button that is pulled by a finger is not pressed when the finger lifts", async () => {
  const onPress = vi.fn();
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(() => <Button onPress={() => onPress()}>Pull</Button>, host);
  const button = host.querySelector("button")!;
  const drag = attachDrag(button, { axis: "y", onMove() {} });
  const point = (type: string, y: number, buttons: number): boolean =>
    button.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 7,
        pointerType: "touch",
        isPrimary: true,
        button: 0,
        buttons,
        clientX: 5,
        clientY: y,
        width: 20,
        height: 20,
        pressure: buttons / 2,
        detail: 0,
      }),
    );
  point("pointerdown", 5, 1);
  point("pointerup", 5, 0);
  await sleep(150);
  expect(onPress, "a tap presses").toHaveBeenCalledTimes(1);
  point("pointerdown", 5, 1);
  for (const y of [12, 20, 30]) point("pointermove", y, 1);
  point("pointerup", 30, 0);
  await sleep(150);
  expect(onPress, "a pull does not").toHaveBeenCalledTimes(1);
  drag.destroy();
  dispose();
});
