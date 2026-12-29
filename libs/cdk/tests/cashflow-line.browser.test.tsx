// `@rivetjs/cdk/cashflow-line`: the arithmetic of a month, and in Chromium a bill that is dragged, keys, reading the line.
import { afterEach, describe, expect, it } from "vitest";
import {
  attachCashflowLine,
  cashflowLevels,
  cashflowPlan,
  dateOf,
  dayOf,
  type CashflowLineItem,
  type CashflowLineOptions,
  cashflowShape,
  FIELD,
  type CashflowPlan,
} from "../cashflow-line/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
});
const send = (target: EventTarget, type: string, x: number, y = 0, pointerType = "touch") =>
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      pointerId: 1,
      isPrimary: true,
      pointerType,
      button: 0,
      buttons: pointerType === "mouse" ? 0 : 1,
    }),
  );
const first = dayOf("2026-12-01");
const on = (date: number) => first + date - 1;
const items: CashflowLineItem[] = [
  { id: "food", amount: -12000, day: on(5) },
  { id: "rent", amount: -95000, day: on(15) },
  { id: "gifts", amount: -16000, day: on(23) },
  { id: "pay", amount: 210000, day: on(27), isFixed: true },
];

function mount(options: Partial<CashflowLineOptions> = {}) {
  host = document.createElement("div");
  host.innerHTML = `<div data-cashflow-line><div data-cashflow-field style="position:relative;container-type:inline-size;width:300px;height:320px">
<svg viewBox="0 0 900 320" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%"><path data-cashflow-line-path /><svg data-cashflow-below x="0" width="900"><path data-cashflow-area /></svg></svg>
<i data-cashflow-zero></i><i data-cashflow-today style="position:absolute;top:0;left:0"></i>
<div data-scrub-plot style="position:absolute;inset:0 0 auto;height:206px"><i data-scrub-mark="from"><b data-scrub-dot></b></i><i data-scrub-mark="to"><b data-scrub-dot></b></i><input data-scrub-input type="range"></div>
${items.map(({ id }) => `<i data-cashflow-stem="${id}"></i><button data-cashflow-item="${id}" role="slider" style="position:absolute;left:0;top:0;width:44px;height:44px;padding:0;border:0"></button>`).join("")}
<div data-cashflow-tip style="position:absolute;left:0;top:0;width:120px"><b data-cashflow-tip-title></b><i data-cashflow-tip-text></i></div></div></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-cashflow-line]")!;
  const plans: CashflowPlan[] = [];
  const moved: [string, string][] = [];
  const state = { items, isDisabled: false };
  const line = attachCashflowLine(root, {
    first,
    count: 31,
    today: on(12),
    balance: 150000,
    daily: 1300,
    get items() {
      return state.items;
    },
    get isDisabled() {
      return state.isDisabled;
    },
    format: (amount) => String(amount / 100),
    formatDay: (day) => dateOf(day),
    describe: (id, day, plan) => `${id} ${dateOf(day)}, lowest ${plan.lowest.balance}`,
    onPlan: (plan) => plans.push(plan),
    onMove: (id, day) => moved.push([id, dateOf(day)]),
    ...options,
  });
  detach = () => line.destroy();
  root.addEventListener("keydown", (event) => line.key(event));
  const item = (id: string) => root.querySelector<HTMLElement>(`[data-cashflow-item="${id}"]`)!;
  const middle = (id: string) => item(id).getBoundingClientRect().left + 22 - root.getBoundingClientRect().left;
  return { root, line, plans, moved, state, item, middle, tip: root.querySelector<HTMLElement>("[data-cashflow-tip]")! };
}

describe("cashflow plan", () => {
  it("counts every day once, finds the lowest one and the first one below zero", () => {
    const plan = cashflowPlan({ first, count: 31, today: on(12), balance: 150000, daily: 1300, moves: items });
    expect(plan.balances[0]).toBe(148700);
    expect(plan.balances[4]).toBe(150000 - 12000 - 5 * 1300);
    expect(plan.balances.at(-1)).toBe(150000 - 12000 - 95000 - 16000 + 210000 - 31 * 1300);
    expect(plan.outOn).toBe(on(23));
    expect(plan.lowest).toEqual({ day: on(26), balance: 150000 - 123000 - 26 * 1300 });
  });

  it("does not know what was lowest before today", () => {
    const plan = cashflowPlan({
      first,
      count: 10,
      today: on(6),
      balance: 100,
      moves: [
        { id: "a", amount: -500, day: on(2) },
        { id: "b", amount: 900, day: on(4) },
      ],
    });
    expect(plan.outOn).toBeUndefined();
    expect(plan.lowest).toEqual({ day: on(6), balance: 500 });
  });

  it("puts bills that would touch on top of each other, fewer of them on a wide screen", () => {
    const near = [
      { id: "a", day: 3 },
      { id: "b", day: 6 },
      { id: "c", day: 7 },
    ];
    expect(cashflowLevels(near, 31, 300)).toEqual({ a: 0, b: 1, c: 2 });
    expect(cashflowLevels(near, 31, 800)).toEqual({ a: 0, b: 0, c: 1 });
  });
});

describe("cashflow line", () => {
  it("keeps bills off the line, also three on top of each other, and marks where the money is today", () => {
    const near = [15, 16, 17].map((date, i) => ({ id: ["rent", "gifts", "pay"][i]!, amount: -60000, day: on(date) }));
    const { root, line, item } = mount({ items: near });
    const top = root.querySelector("[data-cashflow-field]")!.getBoundingClientRect().top;
    const { y } = cashflowShape(line.plan.balances);
    const lowest = y(Math.min(...line.plan.balances));
    for (const { id } of near) {
      const box = item(id).getBoundingClientRect();
      // A coin is 36 px wide, with 4 px around it.
      expect(box.top + 4 - top).toBeGreaterThan(lowest + 2);
      expect(box.bottom - 4 - top).toBeLessThan(FIELD.height - 20);
    }
    const dot = root.querySelector("[data-cashflow-today]")!.getBoundingClientRect();
    expect(dot.top - top).toBeCloseTo(y(line.plan.balances[11]!), 0);
  });

  it("moves a bill with the finger, day by day, and the plan with it", async () => {
    const { line, plans, moved, item, middle, tip } = mount();
    const start = middle("rent");
    expect(start).toBeCloseTo(140, 0);
    send(item("rent"), "pointerdown", 100);
    send(window, "pointermove", 105);
    send(window, "pointermove", 125);
    send(window, "pointermove", 145);
    expect(middle("rent") - start).toBeCloseTo(40, 0);
    expect(line.days.rent).toBe(on(19));
    expect(plans.length).toBe(2);
    expect(moved).toEqual([]);
    expect(tip.hasAttribute("data-shown")).toBe(true);
    expect(tip.textContent).toBe("2026-12-19-950");
    send(window, "pointerup", 145);
    expect(moved).toEqual([["rent", "2026-12-19"]]);
    expect(tip.hasAttribute("data-shown")).toBe(false);
    await sleep(900);
    expect(middle("rent")).toBeCloseTo(180, 0);
    expect(item("rent").getAttribute("aria-valuetext")).toContain("rent 2026-12-19");
  });

  it("does not go before tomorrow or past the end, nor when the page scrolls", () => {
    const { line, item } = mount();
    send(item("rent"), "pointerdown", 100);
    send(window, "pointermove", 102, 30);
    send(window, "pointermove", 160, 60);
    expect(line.days.rent).toBe(on(15));
    send(window, "pointerup", 160);
    send(item("rent"), "pointerdown", 100);
    send(window, "pointermove", 94);
    send(window, "pointermove", -500);
    expect(line.days.rent).toBe(on(13));
    send(window, "pointermove", 900);
    expect(line.days.rent).toBe(on(31));
    send(window, "pointerup", 900);
  });

  it("knows the bill when the icon under the finger was made anew before the press arrived", () => {
    const { line, item, root } = mount();
    const icon = document.createElement("b");
    icon.style.cssText = "display:block;height:44px";
    item("rent").append(icon);
    const box = icon.getBoundingClientRect();
    const [x, y] = [box.left + 22, box.top + 22];
    let first: PointerEvent | undefined;
    // As on a resumed page: nobody hears the press itself, it is handed on later.
    root.addEventListener("pointerdown", (event) => ((first = event), event.stopPropagation()), { capture: true, once: true });
    send(icon, "pointerdown", x, y);
    icon.replaceWith(icon.cloneNode(true));
    line.press(first!);
    send(window, "pointermove", x + 8, y);
    send(window, "pointermove", x + 38, y);
    expect(line.days.rent).toBe(on(18));
    send(window, "pointerup", x + 38, y);
  });

  it("goes with the keys, and leaves what is fixed alone", () => {
    const { line, item, moved } = mount();
    const key = (id: string, name: string) => item(id).dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
    key("gifts", "ArrowRight");
    key("gifts", "PageDown");
    expect(moved).toEqual([
      ["gifts", "2026-12-24"],
      ["gifts", "2026-12-17"],
    ]);
    key("pay", "ArrowLeft");
    expect(line.days.pay).toBe(on(27));
    key("gifts", "End");
    expect(line.plan.outOn).toBeUndefined();
    key("gifts", "Home");
    expect(line.days.gifts).toBe(on(13));
  });

  it("reads the line with a mouse, and says what is left on that day", () => {
    const { root, line, tip } = mount();
    const box = root.querySelector("[data-scrub-plot]")!.getBoundingClientRect();
    const event = new PointerEvent("pointermove", { clientX: box.left + 251, clientY: box.top + 50, pointerType: "mouse" });
    line.hover(event);
    expect(tip.textContent).toBe(`${line.plan.balances[25]! / 100}2026-12-26`);
    expect(root.hasAttribute("data-below")).toBe(true);
  });

  it("takes other days from the app and goes there from where it is", async () => {
    const { line, state, middle } = mount();
    state.items = items.map((item) => (item.id === "gifts" ? { ...item, day: on(30) } : item));
    line.refresh();
    const before = middle("gifts");
    await sleep(80);
    expect(middle("gifts")).toBeGreaterThan(before);
    await sleep(1000);
    expect(middle("gifts")).toBeCloseTo(290, 0);
    expect(line.plan.outOn).toBeUndefined();
  });

  it("counts a bill that nobody drew, and takes one that comes later or is made anew", async () => {
    const { root, line, state, item, middle } = mount();
    const sum = () => line.plan.balances.at(-1);
    const before = sum();
    state.items = [...items, { id: "gym", amount: -5000, day: on(20) }];
    line.refresh();
    expect(sum()).toBe(before! - 5000);
    const late = item("rent").cloneNode(true) as HTMLElement;
    late.dataset.cashflowItem = "gym";
    item("rent").after(late);
    const fresh = item("gifts").cloneNode(true) as HTMLElement;
    item("gifts").replaceWith(fresh);
    line.refresh();
    expect(sum()).toBe(before! - 5000);
    await sleep(1000);
    expect(middle("gym")).toBeCloseTo(190, 0);
    send(fresh, "pointerdown", 100);
    send(window, "pointermove", 105);
    send(window, "pointermove", 125);
    expect(line.days.gifts).toBe(on(25));
    send(window, "pointerup", 125);
    // It goes away in the hand: nobody is told where it was dropped.
    const told: string[] = [];
    line.destroy();
    root.remove();
    const second = mount({ onMove: (id) => told.push(id) });
    send(second.item("rent"), "pointerdown", 100);
    send(window, "pointermove", 105);
    send(window, "pointermove", 125);
    second.state.items = items.filter(({ id }) => id !== "rent");
    second.line.refresh();
    expect(told).toEqual([]);
    expect(second.line.days.rent).toBeUndefined();
  });

  it("lets a new bill down out of the line, and leaves the first ones where they stand", async () => {
    const { root, line, state, item } = mount();
    const field = root.querySelector("[data-cashflow-field]")!;
    const height = (element: Element) => element.getBoundingClientRect().top + 22 - field.getBoundingClientRect().top;
    expect(height(item("rent"))).toBeCloseTo(FIELD.lane, 0);
    const late = item("rent").cloneNode(true) as HTMLElement;
    late.dataset.cashflowItem = "gym";
    late.style.transform = "";
    state.items = [...items, { id: "gym", amount: -5000, day: on(20) }];
    item("rent").after(late);
    line.refresh();
    await new Promise(requestAnimationFrame);
    expect(height(late)).toBeLessThan(FIELD.lane - 60);
    expect(late.getAnimations().length).toBe(1);
    expect(item("rent").getAnimations().length).toBe(0);
    await sleep(1000);
    const end = height(late);
    expect(end).toBeGreaterThan(FIELD.lane - 60);
    await sleep(100);
    expect(height(late)).toBe(end);
  });

  it("says which day is read, and by which bill, also when the bubble is somebody else's", () => {
    const read: unknown[] = [];
    const { root, line, item, tip } = mount({ onRead: (reading) => read.push(reading && [reading.day - first + 1, reading.id]) });
    tip.replaceChildren("Mine");
    const box = root.querySelector("[data-scrub-plot]")!.getBoundingClientRect();
    line.hover(new PointerEvent("pointermove", { clientX: box.left + 251, clientY: box.top + 50, pointerType: "mouse" }));
    line.hover(new PointerEvent("pointerleave", { clientX: box.left + 251, clientY: box.top - 50, pointerType: "mouse" }));
    expect(read).toEqual([[26, undefined], null]);
    send(item("rent"), "pointerdown", 100);
    send(window, "pointermove", 105);
    send(window, "pointermove", 125);
    expect(read.at(-1)).toEqual([17, "rent"]);
    expect(tip.textContent).toBe("Mine");
    expect(tip.hasAttribute("data-shown")).toBe(true);
    send(window, "pointerup", 125);
    expect(read.at(-1)).toBe(null);
  });

  it("changes its mind halfway: the line goes on from where it is seen, and ends exactly on the new month", async () => {
    const { root, line, state } = mount();
    const drawn = () => root.querySelector("[data-cashflow-line-path]")!.getAttribute("d")!;
    /** Heights of the drawn line at the days, from top to bottom. */
    const heights = (d: string) => [...d.matchAll(/ (-?[\d.]+)(?=C|$)/g)].map((match) => Number(match[1]));
    const apart = (a: number[], b: number[]) => Math.max(...a.map((y, i) => Math.abs(y - b[i]!)));
    expect(drawn()).toBe(cashflowShape(line.plan.balances).line);
    const start = heights(drawn());
    state.items = items.map((item) => (item.id === "rent" ? { ...item, amount: -20000 } : item));
    line.refresh();
    await sleep(100);
    const halfway = heights(drawn());
    expect(apart(start, halfway)).toBeGreaterThan(3);
    state.items = items.map((item) => (item.id === "rent" ? { ...item, amount: -140000 } : item));
    line.refresh();
    await new Promise(requestAnimationFrame);
    expect(apart(halfway, heights(drawn()))).toBeLessThan(6);
    await sleep(1200);
    expect(drawn()).toBe(cashflowShape(line.plan.balances).line);
    expect(root.querySelector("[data-cashflow-area]")!.getAttribute("d")).toBe(cashflowShape(line.plan.balances).area);
  });

  it("knows every key, and none of them with a modifier or while it is disabled", () => {
    const { line, state, item, moved } = mount();
    const press = (name: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init });
      item("rent").dispatchEvent(event);
      return [line.days.rent! - first + 1, event.defaultPrevented];
    };
    expect(press("ArrowRight")).toEqual([16, true]);
    expect(press("ArrowUp")).toEqual([17, true]);
    expect(press("ArrowLeft")).toEqual([16, true]);
    expect(press("ArrowDown")).toEqual([15, true]);
    expect(press("PageUp")).toEqual([22, true]);
    expect(press("PageDown")).toEqual([15, true]);
    expect(press("End")).toEqual([31, true]);
    expect(press("End")).toEqual([31, true]);
    expect(press("Home")).toEqual([13, true]);
    expect(moved.length).toBe(8);
    for (const modifier of ["altKey", "ctrlKey", "metaKey"]) expect(press("ArrowRight", { [modifier]: true })).toEqual([13, false]);
    expect(press("a")).toEqual([13, false]);
    state.isDisabled = true;
    expect(press("ArrowRight")).toEqual([13, false]);
    expect(moved.length).toBe(8);
  });

  it("goes on when it is disabled in the hand, keeps the day of a drag that was cut off, and what the app has not answered", async () => {
    const read: unknown[] = [];
    const { line, state, item, moved, middle } = mount({
      onRead: (reading) => read.push(reading && [reading.day - first + 1, reading.id]),
    });
    send(item("rent"), "pointerdown", 100);
    send(window, "pointermove", 105);
    send(window, "pointermove", 125);
    state.isDisabled = true;
    send(window, "pointermove", 145);
    expect(line.days.rent).toBe(on(19));
    expect(item("rent").hasAttribute("data-dragging")).toBe(true);
    send(window, "pointercancel", 145);
    expect(item("rent").hasAttribute("data-dragging")).toBe(false);
    expect(moved).toEqual([["rent", "2026-12-19"]]);
    expect(read.at(-1)).toBe(null);
    send(item("rent"), "pointerdown", 100);
    send(window, "pointermove", 110);
    send(window, "pointermove", 140);
    expect(line.days.rent).toBe(on(19));
    send(window, "pointerup", 140);
    // The app still says the 15th, and something else has changed: the bill stays where somebody put it.
    state.items = items.map((one) => (one.id === "gifts" ? { ...one, amount: -100 } : one));
    line.refresh();
    expect(line.days.rent).toBe(on(19));
    // Now it says another day: that one counts.
    state.items = items.map((one) => (one.id === "rent" ? { ...one, day: on(20) } : one));
    line.refresh();
    expect(line.days.rent).toBe(on(20));
    await sleep(1000);
    expect(middle("rent")).toBeCloseTo(190, 0);
  });

  it("stands bills beside each other as soon as there is room, and stays quiet after it was destroyed", async () => {
    const near = [15, 17].map((date, i) => ({ id: ["rent", "gifts"][i]!, amount: -6000, day: on(date) }));
    const { root, line, item, plans, moved } = mount({ items: near });
    const field = root.querySelector<HTMLElement>("[data-cashflow-field]")!;
    const height = (id: string) => item(id).getBoundingClientRect().top - field.getBoundingClientRect().top;
    expect(height("rent") - height("gifts")).toBeCloseTo(FIELD.level, 0);
    field.style.width = "800px";
    await sleep(1000);
    expect(height("rent")).toBeCloseTo(height("gifts"), 0);
    line.destroy();
    const before = plans.length;
    send(item("rent"), "pointerdown", 100);
    send(window, "pointermove", 160);
    send(window, "pointerup", 160);
    expect(plans.length).toBe(before);
    expect(moved).toEqual([]);
  });
});
