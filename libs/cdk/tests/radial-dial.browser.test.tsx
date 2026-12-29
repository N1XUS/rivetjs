// `@rivetjs/cdk/radial-dial` in Chromium: turning around the middle, friction and rest on a step, ends, taps, keys, values from
// outside, places of the digits, marks, and who gets a finger: the ring or the page.
import { signal } from "@rivetjs/reactivity";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { afterEach, describe, expect, it } from "vitest";
import { cdp } from "vitest/browser";
import { attachRadialDial, dialDigits, dialMarks, dialStepsPerMark, dialValue, markLit, type RadialDialOptions } from "../radial-dial/index.tsx";
import { dialFlight } from "../radial-dial/flight.ts";
import { RadialDial } from "../../ui/src/components/radial-dial/index.ts";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
});

const R = 144;
function mount(options: Partial<RadialDialOptions> & { value?: number } = {}, dir = "ltr") {
  const range = { min: options.min ?? 0, max: options.max ?? 60, step: options.step ?? 1 };
  const value = options.value ?? range.min;
  const digits = dialDigits(String(value), range, 2);
  host = document.createElement("div");
  host.dir = dir;
  host.innerHTML = `<form><div data-radial-dial><div data-dial-wheel style="position:relative;width:${2 * R}px;height:${2 * R}px;touch-action:none">
${dialMarks(range)
  .map((mark) => `<i data-dial-mark data-at="${mark.index}"></i>`)
  .join("")}
<div data-dial-knob></div><div><b data-dial-number>${digits.whole.map((char) => `<span data-dial-place>${char}</span>`).join("")}${digits.small ? `<sup data-dial-small>${digits.small}</sup>` : ""}</b></div>
<input data-dial-input type="range" name="time" min="${range.min}" max="${range.max}" step="${range.step}" value="${value}"></div></div></form>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-radial-dial]")!;
  const seen: number[] = [];
  const ends: number[] = [];
  const decimals = String(range.step).split(".")[1]?.length ?? 0;
  const settings: RadialDialOptions = {
    formatValue: (at) => at.toFixed(decimals),
    ...options,
    ...range,
    onChange: (at) => seen.push(at),
    onChangeEnd: (at) => ends.push(at),
  };
  const dial = attachRadialDial(root, settings);
  detach = () => dial.destroy();
  const wheel = root.querySelector<HTMLElement>("[data-dial-wheel]")!;
  return {
    root,
    dial,
    settings,
    seen,
    ends,
    wheel,
    marks: [...root.querySelectorAll<HTMLElement>("[data-dial-mark]")],
    knob: root.querySelector<HTMLElement>("[data-dial-knob]")!,
    number: root.querySelector<HTMLElement>("[data-dial-number]")!,
    input: root.querySelector<HTMLInputElement>("input")!,
  };
}

let time = 0;
/** `angle` from the top, clockwise. */
const send = (wheel: HTMLElement, type: string, angle: number, { radius = 120, wait = 16 } = {}) => {
  const box = wheel.getBoundingClientRect();
  const turn = (angle * Math.PI) / 180;
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: box.left + R + Math.sin(turn) * radius,
    clientY: box.top + R - Math.cos(turn) * radius,
    pointerId: 1,
    isPrimary: true,
    buttons: 1,
    pointerType: "touch",
  });
  Object.defineProperty(event, "timeStamp", { value: (time += wait) });
  (type === "pointerdown" ? wheel : window).dispatchEvent(event);
};
const turn = (wheel: HTMLElement, from: number, by: number, { release = "pointerup" as string | false, rests = true, radius = 120 } = {}) => {
  send(wheel, "pointerdown", from, { radius });
  for (let i = 1; i <= 10; i++) send(wheel, "pointermove", from + (by * i) / 10, { radius });
  if (rests) for (let i = 0; i < 3; i++) send(wheel, "pointermove", from + by, { radius, wait: 50 });
  if (release) send(wheel, release, from + by, { radius, wait: 8 });
};
const angleOf = (knob: HTMLElement): number => {
  const { a, b } = new DOMMatrix(getComputedStyle(knob).transform);
  return (Math.atan2(b, a) * 180) / Math.PI;
};
const settled = async (root: HTMLElement) => {
  for (let i = 0; i < 90 && root.hasAttribute("data-active"); i++) await sleep(50);
};
const textOf = (number: HTMLElement) => [...number.children].map((place) => place.textContent).join("|");

describe("dial scale", () => {
  it("keeps marks apart and lights the ones behind the pointer", () => {
    expect(dialStepsPerMark({ min: 0, max: 60, step: 1 })).toBe(1);
    expect(dialStepsPerMark({ min: 0, max: 100, step: 1 })).toBe(2);
    expect(dialStepsPerMark({ min: 0, max: 1000, step: 1 })).toBe(20);
    const marks = dialMarks({ min: 10, max: 40, step: 0.5 });
    expect(marks.length).toBe(61);
    expect(marks.at(-1)).toMatchObject({ value: 40, angle: 300, isMajor: true });
    expect(markLit(0, 0, 5)).toBe(0);
    expect([20, 25, 30, 35].map((angle) => markLit(angle, 27.5, 5))).toEqual([1, 1, 0.5, 0]);
  });

  it("gives every digit a place", () => {
    const half = { min: 5, max: 40, step: 0.5 };
    expect(dialDigits("9.5", half, 2)).toEqual({ whole: ["", "9"], small: ".5" });
    expect(dialDigits("10,0", half, 2)).toEqual({ whole: ["1", "0"], small: ",0" });
    // A thousands separator is not a decimal one.
    expect(dialDigits("1,250", { min: 0, max: 2000, step: 1 }).whole).toEqual(["1", ",", "2", "5", "0"]);
  });

  it("a flick runs on by friction and ends exactly on a step", () => {
    const range = { min: 0, max: 60, step: 1 };
    const { index, samples } = dialFlight(50, 400, range);
    // 400 / 2.6 degrees without a brake at the end.
    expect(index * 5).toBeGreaterThan(170);
    expect(index * 5).toBeLessThan(210);
    expect(samples.at(-1)).toBe(index * 5);
    for (let i = 1; i < samples.length; i++) expect(Math.abs(samples[i]! - samples[i - 1]!)).toBeLessThan(8);
    expect(dialFlight(290, 900, range).index).toBe(60);
  });
});

describe("radial dial", () => {
  it("keeps the digits readable while steps come faster than a digit slides", async () => {
    const { wheel, number } = mount({ value: 11 });
    const last = number.querySelectorAll<HTMLElement>("[data-dial-place]")[1]!;
    send(wheel, "pointerdown", -90);
    send(wheel, "pointermove", -84);
    await sleep(40);
    let palest = 1;
    for (let angle = -78; angle < -45; angle += 6) {
      send(wheel, "pointermove", angle);
      palest = Math.min(palest, Number(getComputedStyle(last).opacity));
      await sleep(16);
    }
    expect(last.textContent).not.toBe("1");
    expect(palest).toBeGreaterThan(0.7);
  });

  it("turns with the finger from the first pixel, clockwise is more, and rests on a step", async () => {
    const { root, wheel, knob, number, input, seen, ends } = mount({ value: 20 });
    turn(wheel, 40, 11, { release: false });
    // 20 minutes stand at -50 degrees.
    expect(angleOf(knob)).toBeCloseTo(-39, 0);
    expect(seen).toEqual([21, 22]);
    send(wheel, "pointerup", 51);
    await settled(root);
    expect(angleOf(knob)).toBeCloseTo(-40, 1);
    expect(input.value).toBe("22");
    expect(input.getAttribute("aria-valuetext")).toBe("22");
    expect(textOf(number)).toBe("2|2");
    expect(ends).toEqual([22]);
  });

  it("counts the way around the middle, also over the gap at the bottom and more than once around", async () => {
    const { root, wheel, dial } = mount({ value: 0, max: 600, step: 10 });
    turn(wheel, 150, 60);
    await settled(root);
    expect(dial.value).toBe(120);
    turn(wheel, 100, -40);
    await settled(root);
    expect(dial.value).toBe(40);
  });

  it("is slower than the finger near the middle", async () => {
    const { root, wheel, dial } = mount({ value: 30 });
    turn(wheel, 0, 60, { radius: 20 });
    await settled(root);
    expect(dial.value).toBeGreaterThanOrEqual(30);
    expect(dial.value).toBeLessThan(33);
  });

  it("runs on after a flick; a finger stops it on the nearest step", async () => {
    const { root, wheel, dial, ends } = mount({ value: 0 });
    turn(wheel, -100, 80, { rests: false });
    await sleep(100);
    send(wheel, "pointerdown", 0);
    const caught = dial.value;
    expect(caught).toBeGreaterThan(17);
    await sleep(80);
    expect(dial.value).toBe(caught);
    expect(ends).toEqual([]);
    send(wheel, "pointerup", 0);
    await settled(root);
    expect(Math.abs(dial.value - caught)).toBeLessThanOrEqual(1);
    expect(ends).toEqual([dial.value]);
  });

  it("pulls back at an end", async () => {
    const { root, wheel, knob, dial } = mount({ value: 58 });
    turn(wheel, 0, 60, { release: false });
    expect(dial.value).toBe(60);
    expect(angleOf(knob)).toBeGreaterThan(155);
    expect(angleOf(knob)).toBeLessThan(175);
    send(wheel, "pointerup", 60);
    await settled(root);
    expect(angleOf(knob)).toBeCloseTo(150, 1);
  });

  it("a tap on the scale turns there, a tap in the middle and a cancelled finger change nothing", async () => {
    const { root, wheel, dial } = mount({ value: 10 });
    send(wheel, "pointerdown", 0, { radius: 20 });
    send(wheel, "pointerup", 0, { radius: 20 });
    await settled(root);
    expect(dial.value).toBe(10);
    turn(wheel, 0, 40, { release: "pointercancel" });
    await settled(root);
    expect(dial.value).toBe(10);
    send(wheel, "pointerdown", 51);
    expect(dial.value).toBe(10);
    send(wheel, "pointerup", 51);
    await settled(root);
    expect(dial.value).toBe(40);
  });

  it("a key moves the value at once, the dial follows", async () => {
    const { root, dial, input, knob, seen, ends } = mount({ value: 20, min: 10, max: 40, step: 0.5 });
    input.value = "20.5";
    dial.input(new Event("input"));
    expect(seen).toEqual([20.5]);
    await settled(root);
    expect(angleOf(knob)).toBeCloseTo(-45, 1);
    expect(ends).toEqual([20.5]);
    expect(seen).toEqual([20.5]);
  });

  it("a value from outside is shown without a report, not under a finger; form reset", async () => {
    const { root, dial, wheel, input, number, seen, ends } = mount({ value: 9 });
    dial.show(10);
    expect(textOf(number)).toBe("1|0");
    await settled(root);
    expect(input.value).toBe("10");
    expect([seen, ends]).toEqual([[], []]);
    turn(wheel, 0, 20, { release: false });
    dial.show(50);
    expect(dial.value).toBe(14);
    send(wheel, "pointerup", 20);
    await settled(root);
    input.form!.reset();
    await sleep(30);
    await settled(root);
    expect(dial.value).toBe(9);
    expect(new FormData(input.form!).get("time")).toBe("9");
  });

  it("the number keeps its places", async () => {
    const { dial, number } = mount({ value: 9.5, min: 5, max: 40, step: 0.5 });
    expect(textOf(number)).toBe("|9|.5");
    dial.show(10);
    expect(textOf(number)).toBe("1|0|.0");
    expect(number.style.getPropertyValue("--empty")).toBe("0");
    dial.show(9);
    expect(number.style.getPropertyValue("--empty")).toBe("1");
    // Left to right, one after the other.
    dial.show(38.5);
    const lengths = [...number.children].map((place) => Number(place.getAnimations()[0]?.effect?.getTiming().duration));
    expect(lengths).toEqual([150, 176, 202]);
  });

  it("marks grow near the pointer, light up behind it and shrink back after it went by", async () => {
    const { root, dial, wheel, marks } = mount({ value: 0 });
    turn(wheel, 0, 100, { release: false });
    await sleep(40);
    const near = (at: number) => Number(marks[at]!.style.getPropertyValue("--near"));
    expect(near(20)).toBeCloseTo(1, 1);
    expect(near(10)).toBeGreaterThan(0.3);
    expect(marks[19]!.style.getPropertyValue("--lit")).toBe("1.00");
    expect(marks[21]!.style.getPropertyValue("--lit")).toBe("0.00");
    send(wheel, "pointerup", 100, { wait: 100 });
    await settled(root);
    await sleep(700);
    expect(near(10)).toBe(0);
    dial.wave();
    await sleep(250);
    expect(Math.max(...marks.slice(24, 40).map((_, i) => near(24 + i)))).toBeGreaterThan(0.4);
    await sleep(1200);
    expect(near(50)).toBe(0);
  });

  it("does nothing when disabled; clockwise is more on right to left pages too", async () => {
    const off = mount({ value: 20, isDisabled: true });
    turn(off.wheel, 0, 40);
    expect(off.root.hasAttribute("data-active")).toBe(false);
    detach!();
    host!.remove();
    const { root, wheel, dial } = mount({ value: 20 }, "rtl");
    turn(wheel, 0, 25);
    await settled(root);
    expect(dial.value).toBe(25);
  });

  it("another range: the dial turns from where it is to the new place", async () => {
    const { root, dial, settings, input, knob } = mount({ value: 30 });
    settings.min = 20;
    settings.max = 40;
    input.min = "20";
    input.max = "40";
    dial.refresh();
    expect(angleOf(knob)).toBeCloseTo(0, 0);
    expect(dial.value).toBe(30);
    await settled(root);
    expect(dialValue(10, settings)).toBe(30);
    expect(angleOf(knob)).toBeCloseTo(0, 1);
  });
});

describe("a finger on the page", () => {
  const frames = (n = 3) =>
    new Promise<void>((resolve) => {
      const step = () => (n-- ? requestAnimationFrame(step) : resolve());
      step();
    });
  /** Chromium's own touch input: the browser decides about scrolling. */
  const finger = async (type: string, points: { x: number; y: number }[]) => {
    const box = window.frameElement?.getBoundingClientRect() ?? { left: 0, top: 0, width: innerWidth };
    const scale = box.width / innerWidth;
    await (cdp() as unknown as { send(method: string, params: object): Promise<unknown> }).send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map(({ x, y }) => ({ x: box.left + x * scale, y: box.top + y * scale })),
    });
    await frames(2);
  };
  /** The dial of `mount` with a ring that keeps the finger and a middle that leaves it to the page. */
  const onPage = () => {
    const dial = mount({ value: 30 });
    host!.style.cssText = "height:3000px";
    dial.wheel.style.touchAction = "auto";
    const ring = document.createElement("div");
    ring.style.cssText = "position:absolute;inset:0;border-radius:50%;touch-action:none";
    const middle = document.createElement("div");
    middle.dataset.dialMiddle = "";
    middle.style.cssText = "position:absolute;inset:31.25%;border-radius:50%";
    dial.wheel.append(ring, middle);
    scrollTo(0, 0);
    const box = dial.wheel.getBoundingClientRect();
    return { ...dial, middle, x: box.left + R, y: box.top + R };
  };
  const pull = async (x: number, y: number, dy: number) => {
    await finger("touchStart", [{ x, y }]);
    for (let i = 1; i <= 10; i++) await finger("touchMove", [{ x, y: y + (dy * i) / 10 }]);
    await finger("touchEnd", []);
  };
  afterEach(() => scrollTo(0, 0));

  it("scrolls the page from the middle, the dial stays", async () => {
    const { root, dial, seen, x, y } = onPage();
    await pull(x + 10, y + 20, -120);
    expect(scrollY).toBeGreaterThan(60);
    expect(root.hasAttribute("data-active")).toBe(false);
    expect([dial.value, seen]).toEqual([30, []]);
  });

  it("turns the dial from the ring, the page stays", async () => {
    const { root, dial, x, y } = onPage();
    await pull(x + 120, y + 40, -100);
    expect(scrollY).toBe(0);
    await settled(root);
    expect(dial.value).toBeLessThan(30);
  });

  it("a finger in the middle stops a dial that still turns, on the nearest step", async () => {
    const { root, wheel, middle, dial, ends } = onPage();
    turn(wheel, -100, 60, { rests: false });
    await sleep(80);
    const caught = dial.value;
    send(middle, "pointerdown", 0, { radius: 20 });
    expect(root.hasAttribute("data-held")).toBe(false);
    await settled(root);
    expect(Math.abs(dial.value - caught)).toBeLessThanOrEqual(1);
    expect(ends).toEqual([dial.value]);
  });
});

it("works without its slider, knob and number, and finds a number that comes later", () => {
  const { root, dial, settings, input, number, knob } = mount({ value: 20 });
  dial.destroy();
  input.remove();
  number.remove();
  knob.remove();
  const bare = attachRadialDial(root, settings);
  detach = () => bare.destroy();
  bare.show(30);
  expect(bare.value).toBe(30);
  root.append(number);
  bare.show(31);
  expect(bare.value).toBe(31);
  bare.refresh();
  expect([bare.value, textOf(number)]).toEqual([31, "3|1"]);
});

describe("a turn that is cut short", () => {
  it("another scale under a finger lets go of it, and the finger moves nothing after that", async () => {
    const held: boolean[] = [];
    const { root, dial, settings, input, wheel, seen, ends } = mount({ value: 20, onHold: (isHeld) => held.push(isHeld) });
    turn(wheel, 0, 25, { release: false });
    expect(dial.value).toBe(25);
    settings.max = 100;
    input.max = "100";
    dial.refresh();
    expect([held, root.hasAttribute("data-held")]).toEqual([[true, false], false]);
    const before = seen.length;
    send(wheel, "pointermove", 60);
    send(wheel, "pointerup", 60);
    await settled(root);
    expect([dial.value, seen.length, ends]).toEqual([25, before, []]);
  });

  it("a finger that caught a flick and is taken away leaves the dial on the step it was caught on", async () => {
    const { root, wheel, dial, ends } = mount({ value: 0 });
    turn(wheel, -100, 80, { rests: false });
    await sleep(100);
    send(wheel, "pointerdown", 0);
    const caught = dial.value;
    send(wheel, "pointermove", 30);
    expect(dial.value).toBeGreaterThan(caught);
    send(wheel, "pointercancel", 30);
    await settled(root);
    expect([dial.value, ends]).toEqual([caught, [caught]]);
  });

  it("a key takes a gliding dial over and ends it once", async () => {
    const { root, wheel, dial, input, ends } = mount({ value: 0 });
    turn(wheel, -100, 80, { rests: false });
    await sleep(60);
    input.value = "3";
    dial.input(new Event("input"));
    expect(dial.value).toBe(3);
    await settled(root);
    expect([dial.value, ends]).toEqual([3, [3]]);
  });

  it("taken away under a finger it hears nothing more", async () => {
    const held: boolean[] = [];
    const { root, dial, wheel, seen, ends } = mount({ value: 20, onHold: (isHeld) => held.push(isHeld) });
    turn(wheel, 0, 25, { release: false });
    const before = seen.length;
    dial.destroy();
    send(wheel, "pointermove", 90);
    send(wheel, "pointerup", 90);
    await sleep(100);
    expect([held, seen.length, ends]).toEqual([[true, false], before, []]);
    expect([root.hasAttribute("data-active"), root.hasAttribute("data-held")]).toEqual([false, false]);
  });
});

it("ui: a dial whose app refuses the value turns back, and draws another scale around the value of now", async () => {
  const max = signal(60);
  const ends: number[] = [];
  render(() => <RadialDial aria-label="Timer" value={() => 20} max={max()} labelEvery={5} onChangeEnd={(value) => ends.push(value)} />);
  await flush();
  const root = document.querySelector<HTMLElement>("[data-radial-dial]")!;
  const input = root.querySelector("input")!;
  input.value = "40";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await settled(root);
  expect([ends, input.value, textOf(root.querySelector("[data-dial-number]")!)]).toEqual([[40], "20", "2|0"]);
  max.set(100);
  await flush();
  await settled(root);
  expect(root.querySelectorAll("[data-dial-mark]").length).toBe(51);
  expect([input.max, input.value]).toEqual(["100", "20"]);
  expect(textOf(root.querySelector("[data-dial-number]")!)).toBe("|2|0");
  expect(angleOf(root.querySelector("[data-dial-knob]")!)).toBeCloseTo(-90, 0);
  cleanup();
});
