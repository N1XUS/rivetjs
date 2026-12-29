// `@rivetjs/cdk/energy-flow` in Chromium: the day under a finger, now, keys, new data, and dots that come to rest.
import { afterEach, describe, expect, it } from "vitest";
import { attachEnergyFlow, ENERGY_STREAMS, type EnergyFlowOptions, type EnergyMoment } from "../energy-flow/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const HOUR = 3_600_000;
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
});

/** Sun only from 6 to 18, three kilowatts at noon. */
const MOMENTS: EnergyMoment[] = Array.from({ length: 25 }, (_, hour) => ({ at: hour * HOUR, home: 1, sun: Math.max(0, 3 - Math.abs(hour - 12) / 2) }));

function mount(options: Partial<EnergyFlowOptions> = {}, value = "24") {
  host = document.createElement("div");
  host.innerHTML = `<style>[data-energy-day]{position:relative;width:240px;height:70px;touch-action:pan-y}[data-energy-dot]{position:absolute;inset:0}path{stroke-dasharray:.01 16}</style>
<div data-energy-flow><svg>${ENERGY_STREAMS.map((name) => `<g data-energy-stream="${name}"><path></path><path></path></g>`).join("")}</svg>
<div data-energy-place="sun"><span data-energy-value></span></div><div data-energy-place="home"><span data-energy-value></span></div>
<b data-energy-time></b><span data-energy-text></span><div data-energy-day><span data-energy-dot></span><input data-energy-input type="range" min="0" max="48" value="24"></div></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-energy-flow]")!;
  const seen: (number | null)[] = [];
  const settings = {
    moments: MOMENTS,
    from: 0,
    to: 24 * HOUR,
    now: 12 * HOUR,
    words: (moment, flows, at) => ({
      time: (at / HOUR).toFixed(1),
      text: flows.gridHome > 0.1 ? "grid" : "sun",
      values: { sun: (moment.sun ?? 0).toFixed(1), home: moment.home.toFixed(1) },
      idle: new Set(moment.sun ? [] : ["sun"]),
    }),
    onScrub: (at) => seen.push(at),
    ...options,
  } as { -readonly [K in keyof EnergyFlowOptions]: EnergyFlowOptions[K] };
  root.querySelector("input")!.value = value;
  const flow = attachEnergyFlow(root, settings);
  detach = () => flow.destroy();
  const find = <T extends Element = HTMLElement>(name: string) =>
    root.querySelector<T>(name.startsWith("[") || name === "input" ? name : `[data-energy-${name}]`)!;
  const width = (name: string) => Number(find(`stream=${name}`).firstElementChild!.getAttribute("stroke-width"));
  return { root, flow, settings, seen, find, width, day: find("day") };
}
const send = (target: EventTarget, type: string, x: number, y = 30) => {
  const box = host!.querySelector("[data-energy-day]")!.getBoundingClientRect();
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: box.left + x,
      clientY: box.top + y,
      pointerId: 1,
      isPrimary: true,
      buttons: 1,
      pointerType: "touch",
    }),
  );
};

describe("energy flow", () => {
  it("draws now, streams as wide as their power", () => {
    const { root, find, width, seen } = mount();
    expect(find("time").textContent).toBe("12.0");
    expect(find("place=sun").textContent).toBe("3.0");
    expect(width("sunGrid")).toBeCloseTo(width("sunHome") * 2, 0);
    expect(width("gridHome")).toBe(0);
    expect(root.hasAttribute("data-away")).toBe(false);
    expect(seen).toEqual([]);
  });

  it("the time follows the finger from where it was grabbed", async () => {
    const { root, day, find, width, seen } = mount();
    send(day, "pointerdown", 200);
    send(window, "pointermove", 192);
    expect(find("time").textContent).toBe("12.0");
    // 80 px are 8 hours.
    send(window, "pointermove", 112);
    expect(find("time").textContent).toBe("4.0");
    expect(find("place=sun").hasAttribute("data-idle")).toBe(true);
    expect(width("sunHome")).toBe(0);
    expect(width("gridHome")).toBeGreaterThan(2);
    expect(find("dot").getBoundingClientRect().left - day.getBoundingClientRect().left).toBeCloseTo(40, 0);
    expect(root.hasAttribute("data-away")).toBe(true);
    expect(seen.at(-1)).toBe(4 * HOUR);
    await sleep(120);
    send(window, "pointermove", 112);
    send(window, "pointerup", 112);
    await sleep(700);
    // It stays there: somebody wants to look at it.
    expect(find("time").textContent).toBe("4.0");
  });

  it("a scroll that starts on the day changes nothing, a tap goes there, near now is now", async () => {
    const { day, find, root } = mount();
    send(day, "pointerdown", 100);
    send(window, "pointermove", 102, 60);
    send(window, "pointerup", 60, 60);
    expect(find("time").textContent).toBe("12.0");
    send(day, "pointerdown", 180);
    send(window, "pointerup", 180);
    await sleep(900);
    expect(find("time").textContent).toBe("18.0");
    send(day, "pointerdown", 122);
    send(window, "pointerup", 122);
    await sleep(900);
    expect(find("time").textContent).toBe("12.0");
    expect(root.hasAttribute("data-away")).toBe(false);
  });

  it("keys go in half hours; Now runs back and takes the focus along", async () => {
    const { flow, find, seen } = mount();
    const input = find<HTMLInputElement>("input");
    input.value = "0";
    flow.input();
    await sleep(800);
    expect(find("time").textContent).toBe("0.0");
    expect(input.getAttribute("aria-valuetext")).toBe("0.0. grid");
    flow.goNow();
    expect(document.activeElement).toBe(input);
    await sleep(1300);
    expect(input.value).toBe("24");
    expect(seen.at(-1)).toBe(null);
  });

  it("new data goes over, it does not jump, and now moves on", async () => {
    const { flow, settings, find, width } = mount();
    const before = width("sunHome");
    settings.moments = MOMENTS.map((moment) => ({ ...moment, home: 3 }));
    settings.now = 12.5 * HOUR;
    flow.refresh();
    expect(find("time").textContent).toBe("12.5");
    // The scale of the picture did not change: only the power did.
    expect(width("sunHome")).toBeLessThan(before * 1.5);
    await sleep(700);
    expect(find("place=home").textContent).toBe("3.0");
    expect(width("sunHome")).toBeCloseTo(before * 2.75, 0);
  });

  it("the first key of a page counts, and so does every one while the time still runs", async () => {
    // The key has moved the slider before anything is attached.
    const { flow, find } = mount({}, "20");
    const input = find<HTMLInputElement>("input");
    expect(input.value).toBe("20");
    flow.input();
    for (let i = 0; i < 4; i++) {
      await sleep(40);
      input.stepDown();
      flow.input();
    }
    await sleep(800);
    expect(find("time").textContent).toBe("8.0");
  });

  it("the dots drift in a browser animation that ends", async () => {
    // Right after the page has come the stylesheet lets them drift.
    await sleep(Math.max(0, 2600 - performance.now()));
    const { flow, find } = mount();
    flow.input();
    const drift = find("stream=sunHome").children[1]!.getAnimations();
    expect(drift).toHaveLength(1);
    expect(drift[0]!.effect!.getComputedTiming().endTime).toBe(6300);
  });

  it("a place that comes later, or is made anew, gets its number and its store", async () => {
    const { root, flow, settings, find } = mount();
    const words = settings.words;
    settings.words = (moment, flows, at) => {
      const said = words(moment, flows, at);
      return { ...said, store: "80%", values: { ...said.values, car: String(moment.car ?? 0) }, idle: new Set(moment.car ? [] : ["car"]) };
    };
    settings.moments = MOMENTS.map((moment) => ({ ...moment, car: moment.at < 12 * HOUR ? 2 : 0 }));
    find("place=home").remove();
    root
      .querySelector("svg")!
      .insertAdjacentHTML(
        "afterend",
        `<div data-energy-place="home"><span data-energy-value></span></div><div data-energy-place="car"><span data-energy-value></span><i data-energy-store></i></div>`,
      );
    flow.refresh();
    await sleep(500);
    expect(find("place=home").textContent).toBe("1.0");
    expect(find("place=car").textContent).toBe("080%");
    expect(find("place=car").hasAttribute("data-idle")).toBe(true);
  });

  it("works without any of its parts, and finds them when they come", async () => {
    const { root, flow, settings, find } = mount();
    detach!();
    const pieces = [find("time"), find("text"), find("place=sun"), find("day")];
    const places = pieces.map((piece) => piece.nextSibling);
    for (const piece of pieces) piece.remove();
    find("[data-energy-value]").remove();
    const seen: string[] = [];
    const next = attachEnergyFlow(root, { ...settings, onView: ({ words, at }) => void seen.push(`${at / HOUR} ${words.time}`) });
    detach = () => next.destroy();
    expect(next).not.toBe(flow);
    next.look(6 * HOUR);
    await sleep(1200);
    expect(seen.at(-1)).toBe("6 6.0");
    pieces.forEach((piece, i) => root.insertBefore(piece, places[i]?.isConnected ? places[i]! : null));
    next.refresh();
    await sleep(500);
    expect([find("time").textContent, find("text").textContent]).toEqual(["6.0", "grid"]);
    // The day that came later is under the finger again.
    send(find("day"), "pointerdown", 60);
    send(window, "pointermove", 70);
    send(window, "pointermove", 140);
    expect(find("time").textContent).toBe("13.0");
    send(window, "pointerup", 140);
  });

  it("looks at a moment that somebody else sets, once, and tells nobody what they said themselves", async () => {
    const { flow, seen, find, root } = mount();
    flow.look(18 * HOUR);
    await sleep(1200);
    expect(find("time").textContent).toBe("18.0");
    expect(root.hasAttribute("data-away")).toBe(true);
    const count = seen.length;
    flow.look(18 * HOUR);
    await sleep(80);
    expect(seen.length).toBe(count);
    flow.look(null);
    await sleep(1500);
    expect(find("time").textContent).toBe("12.0");
    expect(seen.at(-1)).toBe(null);
  });

  it("an app that sends back what it is told does not stop the time on its way", async () => {
    let send: (at: number | null) => void = () => {};
    const { flow, find } = mount({ onScrub: (at) => send(at) });
    send = (at) => flow.look(at);
    flow.look(18 * HOUR);
    await sleep(1200);
    expect(find("time").textContent).toBe("18.0");
    flow.goNow();
    await sleep(1500);
    expect(find("time").textContent).toBe("12.0");
  });
});

describe("energy flow, one thing in the middle of another", () => {
  it("new data under a finger: the numbers change, the moment stays at the finger", async () => {
    const { day, find, flow, settings } = mount();
    send(day, "pointerdown", 120);
    send(window, "pointermove", 110);
    send(window, "pointermove", 80);
    const at = find("time").textContent;
    settings.moments = MOMENTS.map((moment) => ({ ...moment, home: 3 }));
    settings.now = 12.5 * HOUR;
    flow.refresh();
    flow.look(20 * HOUR);
    await sleep(600);
    expect(find("time").textContent).toBe(at);
    expect(find("place=home").textContent).toBe("3.0");
    send(window, "pointermove", 70);
    expect(Number(find("time").textContent)).toBeLessThan(Number(at));
    send(window, "pointerup", 70);
  });

  it("new data on top of new data goes on from what is seen", async () => {
    const { flow, settings, width } = mount();
    const before = width("sunHome");
    settings.moments = MOMENTS.map((moment) => ({ ...moment, home: 3 }));
    flow.refresh();
    await sleep(100);
    const middle = width("sunHome");
    settings.moments = MOMENTS;
    flow.refresh();
    expect(Math.abs(width("sunHome") - middle)).toBeLessThan(before);
    await sleep(700);
    expect(width("sunHome")).toBeCloseTo(before, 1);
  });

  it("taken away under a finger it stops: no drift, no more words", async () => {
    const { day, find, flow, root } = mount();
    send(day, "pointerdown", 120);
    send(window, "pointermove", 110);
    send(window, "pointermove", 80);
    const at = find("time").textContent;
    flow.destroy();
    send(window, "pointermove", 40);
    send(window, "pointerup", 40);
    await sleep(200);
    expect(find("time").textContent).toBe(at);
    expect([...root.querySelectorAll("path")].flatMap((path) => path.getAnimations())).toHaveLength(0);
  });
});
