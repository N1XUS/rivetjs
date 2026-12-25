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
  type CashflowPlan,
} from "../cashflow-line/index.tsx";
import { cashflowShape, FIELD } from "../cashflow-line/plan.ts";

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
<div data-scrub-plot style="position:absolute;inset:0 0 auto;height:206px"><i data-scrub-mark="from"><b data-scrub-dot></b></i><i data-scrub-mark="to"><b data-scrub-dot></b></i><input type="range"></div>
${items.map(({ id }) => `<i data-cashflow-stem="${id}"></i><button data-cashflow-item="${id}" role="slider" style="position:absolute;left:0;top:0;width:44px;height:44px;padding:0;border:0"></button>`).join("")}
<div data-cashflow-tip style="position:absolute;left:0;top:0;width:120px"><b data-cashflow-tip-title></b><i data-cashflow-tip-text></i></div></div></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-cashflow-line]")!;
  const plans: CashflowPlan[] = [];
  const moved: [string, string][] = [];
  const state = { items };
  const line = attachCashflowLine(root, {
    first,
    count: 31,
    today: on(12),
    balance: 150000,
    daily: 1300,
    get items() {
      return state.items;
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
});
