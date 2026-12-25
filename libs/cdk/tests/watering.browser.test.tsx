// `attachWateringLanes` of `@rivetjs/cdk/watering` in Chromium: minutes and the lines of the pump under a finger, keys, progress, new plans, rest.
import { afterEach, describe, expect, it } from "vitest";
import { cdp } from "vitest/browser";
import { attachWateringLanes, knobTransform, runWatering, startWatering, type WateringLanesOptions, type WateringZone } from "../watering/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const frames = (n = 2) =>
  new Promise<void>((resolve) => {
    const step = () => (n-- ? requestAnimationFrame(step) : resolve());
    step();
  });
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
  scrollTo(0, 0);
});

/** 30 minutes in all. */
const ZONES: WateringZone[] = [
  { id: "a", name: "A", minutes: 10, pressure: 1.2 },
  { id: "b", name: "B", minutes: 20, pressure: 2.8 },
];
type Mutable<T> = { -readonly [K in keyof T]: T[K] };
function mount(given: Partial<WateringLanesOptions> = {}) {
  host = document.createElement("div");
  host.innerHTML = `<style>
[data-watering-time]{position:relative;width:300px;margin:120px 20px 1500px}[data-watering-track]{position:absolute;inset:0;pointer-events:none}[data-watering-row]{display:block;height:40px;touch-action:pan-y}svg{display:block;width:300px;height:40px}
[data-watering-knobs]{position:relative;display:block;width:44px;height:100px;touch-action:none}[data-watering-knob]{position:absolute;inset:0 0 auto;height:27px}
[data-watering-dot],[data-watering-now]{position:absolute;inset:0;pointer-events:none}</style>
<div data-watering-time><div data-watering-track></div>
${ZONES.map(({ id }) => `<div data-watering-row="${id}" tabindex="0"><svg><g data-watering-pieces></g><rect data-watering-grip></rect></svg></div>`).join("")}
<svg><g data-watering-rests></g><rect data-watering-band></rect><line data-watering-line="goAt"></line><line data-watering-line="stopAt"></line>
<path data-watering-curve></path><rect data-watering-done></rect><rect data-watering-done data-until-lost></rect><rect data-watering-lost></rect><g data-watering-hours></g></svg>
<div data-watering-knobs><span data-watering-knob="goAt" tabindex="0"></span><span data-watering-knob="stopAt" tabindex="0"></span></div>
<i data-watering-dot></i><i data-watering-now><b><u data-watering-clock></u></b></i></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-watering-time]")!;
  const heard: string[] = [];
  const options = {
    zones: ZONES,
    settings: { gap: 0, season: 1, pump: { stopAt: 2, goAt: 3, rest: 5 } },
    time: (minute) => `m${minute}`,
    // As an app does it: the new value comes back as a prop.
    onMinutes(zone, minutes, isDone) {
      heard.push(`${zone} ${minutes}${isDone ? " done" : ""}`);
      options.zones = options.zones.map((one) => (one.id === zone ? { ...one, minutes } : one));
      lanes.refresh();
    },
    onOpen: (zone) => heard.push(`open ${zone}`),
    onPump(pump, isDone) {
      heard.push(`${pump.stopAt.toFixed(1)} ${pump.goAt.toFixed(1)}${isDone ? " done" : ""}`);
      options.settings = { ...options.settings, pump };
      lanes.refresh();
    },
    ...given,
  } as Mutable<WateringLanesOptions>;
  const lanes = attachWateringLanes(root, options);
  root.addEventListener("pointerdown", (event) => lanes.press(event));
  root.addEventListener("keydown", (event) => lanes.key(event));
  detach = () => lanes.destroy();
  const find = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-watering-${name}]`)!;
  const pieces = (id: string) => [...find(`row=${id}`).querySelectorAll("rect:not([data-watering-grip])")];
  const share = (element: Element, name: string) => Number.parseFloat(element.getAttribute(name)!);
  return { root, lanes, options, heard, find, pieces, share };
}
const send = (target: EventTarget, type: string, x: number, y: number) =>
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true, buttons: 1, pointerType: "touch" }),
  );
const key = (target: EventTarget, name: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
/** A real finger: the browser decides who gets it. */
const finger = async (type: string, x?: number, y?: number) => {
  const box = window.frameElement?.getBoundingClientRect() ?? { left: 0, top: 0, width: innerWidth };
  const scale = box.width / innerWidth;
  await (cdp() as unknown as { send(name: string, params: object): Promise<void> }).send("Input.dispatchTouchEvent", {
    type,
    touchPoints: x === undefined ? [] : [{ x: box.left + x * scale, y: box.top + y! * scale }],
  });
  await frames();
};
const pull = async (x: number, y: number, dx: number, dy: number) => {
  await finger("touchStart", x, y);
  for (let i = 1; i <= 10; i++) await finger("touchMove", x + (dx * i) / 10, y + (dy * i) / 10);
  await finger("touchEnd");
};
const middle = (element: Element): [number, number] => {
  const box = element.getBoundingClientRect();
  return [box.left + box.width / 2, box.top + box.height / 2];
};

describe("watering lanes", () => {
  it("minutes follow the finger, one call for a minute, and once more when it lets go", async () => {
    const { heard, find, pieces, share } = mount();
    await frames();
    const row = find("row=a");
    const [x, y] = middle(row);
    const before = share(pieces("a")[0]!, "width");
    send(row, "pointerdown", x, y);
    send(window, "pointermove", x + 8, y);
    for (let i = 1; i <= 30; i++) send(window, "pointermove", x + 8 + i, y);
    expect(row.hasAttribute("data-held")).toBe(true);
    const during = heard.slice();
    send(window, "pointerup", x + 38, y);
    expect(new Set(during).size).toBe(during.length);
    expect(heard.at(-1)).toMatch(/^a 1[3-6] done$/);
    expect(heard.filter((one) => one.endsWith("done")).length).toBe(1);
    expect(row.hasAttribute("data-held")).toBe(false);
    await sleep(700);
    expect(share(pieces("a")[0]!, "width")).toBeGreaterThan(before + 2);
  });

  it("a cancelled drag gives the old minutes back", () => {
    const { heard, find, options } = mount();
    const row = find("row=a");
    const [x, y] = middle(row);
    send(row, "pointerdown", x, y);
    for (const dx of [8, 30, 50]) send(window, "pointermove", x + dx, y);
    expect(options.zones[0]!.minutes).toBeGreaterThan(11);
    send(window, "pointercancel", x + 50, y);
    expect(heard.at(-1)).toBe("a 10 done");
  });

  it("a real finger: down scrolls the page and changes nothing, a slanted one along the lane is a drag", async () => {
    const { heard, find } = mount();
    let [x, y] = middle(find("row=a"));
    await pull(x, y, 6, -90);
    expect(heard).toEqual([]);
    await sleep(300);
    expect(scrollY).toBeGreaterThan(30);
    scrollTo(0, 0);
    await sleep(100);
    [x, y] = middle(find("row=a"));
    await pull(x, y, 60, 26);
    expect(heard.at(-1)).toMatch(/^a 1[5-8] done$/);
    expect(scrollY).toBe(0);
  });

  it("a real finger on the lines of the pump moves the nearer one, slanted as well", async () => {
    const { heard, find, options } = mount();
    const [x, y] = middle(find("knob=goAt"));
    await pull(x, y, 24, -16);
    expect(heard.at(-1)).toMatch(/^2\.0 3\.[3-7] done$/);
    expect(scrollY).toBe(0);
    // They never meet.
    const [a, b] = middle(find("knob=stopAt"));
    await pull(a, b, 0, -90);
    const { stopAt, goAt } = options.settings.pump!;
    expect(goAt - stopAt).toBeGreaterThan(0.39);
  });

  it("keys: a minute, five, none, all; Enter opens; the pump by a tenth", () => {
    const { heard, find } = mount();
    const row = find("row=b");
    for (const name of ["ArrowRight", "ArrowDown", "PageUp", "Home", "End", "Enter", "Tab"]) key(row, name);
    expect(heard).toEqual(["b 21 done", "b 20 done", "b 25 done", "b 0 done", "b 30 done", "open b"]);
    heard.length = 0;
    key(find("knob=stopAt"), "ArrowUp");
    expect(heard).toEqual(["2.1 3.0 done"]);
  });

  it("locked: neither finger nor key changes minutes, a press still opens", () => {
    const { heard, find } = mount({ isLocked: true });
    const row = find("row=a");
    const [x, y] = middle(row);
    send(row, "pointerdown", x, y);
    send(window, "pointermove", x + 40, y);
    send(window, "pointerup", x + 40, y);
    key(row, "ArrowRight");
    key(row, "Enter");
    expect(heard).toEqual(["open a"]);
  });

  it("takes over what the server drew, and new pieces come off the one before", async () => {
    const { pieces, options, lanes, share, root } = mount();
    expect(pieces("b").length).toBe(1);
    const [first] = pieces("b");
    options.zones = [ZONES[0]!, { ...ZONES[1]!, portion: 10, soak: 5 }];
    lanes.refresh();
    await frames(3);
    expect(pieces("b").length).toBe(2);
    expect(pieces("b")[0]).toBe(first);
    expect(share(pieces("b")[1]!, "width")).toBeLessThan(20);
    options.zones = ZONES;
    lanes.refresh();
    await sleep(900);
    expect(pieces("b").length).toBe(1);
    lanes.destroy();
    const again = attachWateringLanes(root, options);
    await frames(3);
    expect(pieces("b")).toEqual([first]);
    again.destroy();
  });

  it("shows how far it is, and what was lost in another color", async () => {
    const { root, options, lanes, find, share } = mount();
    expect(root.hasAttribute("data-live")).toBe(false);
    const evening = { zones: ZONES, settings: options.settings };
    options.progress = runWatering({ ...evening, progress: startWatering(evening) }, 6);
    lanes.refresh();
    await frames(3);
    expect(root.hasAttribute("data-live")).toBe(true);
    expect(find("clock").textContent).toBe("m6");
    const [done, past] = root.querySelectorAll("[data-watering-done]");
    expect(share(done!, "width")).toBeGreaterThan(10);
    expect(past!.getAttribute("width")).toBe(done!.getAttribute("width"));
    expect(share(find("lost"), "width")).toBe(0);
    options.progress = { ...options.progress, state: "failed", at: 20, since: 6 };
    lanes.refresh();
    await frames(3);
    expect(share(past!, "width")).toBeLessThan(share(done!, "width") / 2);
    expect(share(find("lost"), "width")).toBeGreaterThan(20);
  });

  it("the handles stand at their lines and never over each other", async () => {
    const { find } = mount({ settings: { gap: 0, season: 1, pump: { stopAt: 2.6, goAt: 3, rest: 5 } } });
    await frames();
    const [high, low] = [find("knob=goAt").getBoundingClientRect(), find("knob=stopAt").getBoundingClientRect()];
    expect(high.bottom).toBeLessThanOrEqual(low.top + 0.5);
    expect(knobTransform(13.5)).toBe("translateY(0.00%)");
  });

  it("no frames at rest, none for a refresh that changes nothing for long", async () => {
    const { root, lanes } = mount();
    await sleep(500);
    let writes = 0;
    const watch = new MutationObserver((list) => (writes += list.length));
    watch.observe(root, { attributes: true, childList: true, characterData: true, subtree: true });
    const real = window.requestAnimationFrame;
    let asked = 0;
    window.requestAnimationFrame = (run) => (asked++, real(run));
    await sleep(200);
    expect(asked).toBe(0);
    lanes.refresh();
    await sleep(200);
    window.requestAnimationFrame = real;
    watch.disconnect();
    expect(asked).toBeLessThan(4);
    expect(writes).toBe(0);
  });
});
