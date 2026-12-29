// `@rivetjs/cdk/currency-swap` in Chromium: the way across, turned round half way; typing in either line; a new currency; the held rate.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  attachCurrencySwap,
  attachRateHold,
  formatRate,
  trendPath,
  trendPoints,
  type CurrencySwapOptions,
  type CurrencySwapValue,
} from "../currency-swap/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
  vi.restoreAllMocks();
});

const EURO: Record<string, number> = { EUR: 1, USD: 1.086, JPY: 163.4, GBP: 0.8412 };
const side = (currency: string, text: string, value: string) =>
  `<div data-currency-side="${currency}" style="height:100px"><span data-currency-coin>x</span><span data-currency-code>${currency}</span>
<span data-currency-figure><span data-currency-text style="display:inline-block;font-variant-numeric:tabular-nums">${text}</span><input data-currency-field value="${value}"></span></div>`;
function mount(options: Partial<CurrencySwapOptions> = {}) {
  host = document.createElement("div");
  host.innerHTML = `<div data-currency-swap style="width:320px"><div data-currency-sides style="position:relative;display:grid;row-gap:10px">${side("EUR", "250.00", "250")}
<button data-currency-turn style="position:absolute;top:80px">Swap</button>${side("USD", "271.50", "271.50")}</div>
<p>1 <i data-currency-unit="from">EUR</i> = <b data-currency-rate>1.0860</b> <i data-currency-unit="to">USD</i></p>
<svg data-currency-line viewBox="0 0 96 40"><path d="M0 0L1 1"/><circle r="3"/></svg>
<button data-currency-pick="EUR">EUR</button><button data-currency-pick="USD">USD</button><button data-currency-pick="JPY">JPY</button></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-currency-swap]")!;
  const reports: [CurrencySwapValue, number][] = [];
  const swap = attachCurrencySwap(root, {
    rate: (from, to) => EURO[to]! / EURO[from]!,
    trend: () => [1, 3, 2],
    fieldLabel: (currency, role) => `${role} ${currency}`,
    onChange: (value, received) => reports.push([value, received]),
    ...options,
  });
  detach = () => swap.destroy();
  root.addEventListener("click", (event) => swap.press(event));
  for (const type of ["focusin", "focusout", "input"]) root.addEventListener(type, (event) => swap.edit(event));
  const boxes = () => [...root.querySelectorAll<HTMLElement>("[data-currency-side]")];
  const of = (currency: string) => root.querySelector<HTMLElement>(`[data-currency-side="${currency}"]`)!;
  const turn = root.querySelector<HTMLElement>("[data-currency-turn]")!;
  const top = (currency: string) => of(currency).getBoundingClientRect().top - root.getBoundingClientRect().top;
  const text = (currency: string) => of(currency).querySelector("[data-currency-text]")!.firstChild!.textContent;
  return { root, swap, reports, boxes, of, turn, top, text };
}

describe("currency swap", () => {
  it("carries both sides across and leaves the page in the order people see", async () => {
    const { swap, boxes, turn, top, of, reports, root } = mount();
    turn.focus();
    turn.click();
    expect(swap.value).toEqual({ from: "USD", to: "EUR", amount: 27150 });
    expect(reports).toEqual([[{ from: "USD", to: "EUR", amount: 27150 }, 25000]]);
    expect(of("USD").dataset.over).toBe("front");
    await sleep(120);
    expect(top("EUR")).toBeGreaterThan(5);
    expect(top("EUR")).toBeLessThan(110);
    expect(Number(getComputedStyle(of("EUR")).opacity)).toBeLessThan(1);
    expect(getComputedStyle(of("USD")).opacity).toBe("1");
    await sleep(1000);
    expect(boxes().map((box) => box.dataset.currencySide)).toEqual(["USD", "EUR"]);
    expect([Math.round(top("USD")), Math.round(top("EUR"))]).toEqual([0, 110]);
    expect(of("USD").style.transform + of("EUR").style.transform + of("EUR").style.opacity).toBe("");
    expect(document.activeElement).toBe(turn);
    expect(of("USD").querySelector("input")!.getAttribute("aria-label")).toBe("pay USD");
    expect(root.querySelector("p")!.textContent).toBe("1 USD = 0.9208 EUR");
  });

  it("turns round half way from where the sides are", async () => {
    const { swap, turn, top, boxes } = mount();
    turn.click();
    await sleep(110);
    const before = top("EUR");
    turn.click();
    const after = top("EUR");
    // At most two pictures further.
    expect(Math.abs(after - before)).toBeLessThan(26);
    expect(swap.value.from).toBe("EUR");
    await sleep(1000);
    expect(boxes().map((box) => box.dataset.currencySide)).toEqual(["EUR", "USD"]);
    expect(Math.round(top("EUR"))).toBe(0);
  });

  it("does not take the focus out of a field", async () => {
    const { swap, of, top } = mount();
    const field = of("EUR").querySelector("input")!;
    field.focus();
    swap.swap();
    await sleep(1100);
    expect(document.activeElement).toBe(field);
    expect([Math.round(top("USD")), Math.round(top("EUR"))]).toEqual([0, 110]);
    swap.swap();
    await sleep(1100);
    expect(Math.round(top("EUR"))).toBe(0);
  });

  it("types in either line, the typed one stays as it is", async () => {
    const { of, text, reports, swap } = mount();
    const field = of("USD").querySelector("input")!;
    field.focus();
    field.value = "100";
    field.dispatchEvent(new InputEvent("input", { bubbles: true }));
    expect(reports.at(-1)).toEqual([{ from: "EUR", to: "USD", amount: 9208 }, 10000]);
    expect(text("EUR")).toBe("92.08");
    field.value = "100.555x";
    field.dispatchEvent(new InputEvent("input", { bubbles: true }));
    expect(field.value).toBe("100.55");
    field.blur();
    expect(text("USD")).toBe("100.55");
    swap.swap();
    expect(swap.value).toEqual({ from: "USD", to: "EUR", amount: 10055 });
  });

  it("changes the currency that is received, or turns around for the one that is paid", async () => {
    const { root, swap, text, of } = mount();
    const pick = (currency: string) => root.querySelector<HTMLElement>(`[data-currency-pick="${currency}"]`)!;
    pick("JPY").click();
    // The letters wait inside their keyframes: Safari holds a `delay` back while the page is busy.
    const letters = of("JPY").querySelector("[data-currency-code]")!.getAnimations({ subtree: true });
    expect(letters.length).toBeGreaterThan(3);
    for (const { effect } of letters) expect(effect!.getTiming().delay).toBe(0);
    // An app that answers every report must not cut off what is on its way.
    swap.refresh();
    expect(swap.value).toEqual({ from: "EUR", to: "JPY", amount: 25000 });
    expect(swap.received).toBe(40850);
    expect(pick("JPY").getAttribute("aria-pressed")).toBe("true");
    expect(pick("USD").getAttribute("aria-pressed")).toBe("false");
    await sleep(1500);
    expect(text("JPY")).toBe("40,850");
    expect(of("JPY").querySelector("[data-currency-coin]")!.textContent).toBe("¥");
    expect(of("JPY").querySelector("[data-currency-code]")!.innerHTML).toBe("JPY");
    expect(root.querySelector("[data-currency-rate]")!.textContent).toBe("163.4000");
    expect(root.querySelector("path")!.getAttribute("d")).toBe(trendPath(trendPoints([1, 3, 2], 96, 40)));
    pick("EUR").click();
    expect(swap.value).toEqual({ from: "JPY", to: "EUR", amount: 40850 });
  });

  it("bends the one line there is, and turns it round half way with the place and the speed it has", async () => {
    const days: Record<string, number[]> = { USD: [1, 3, 2, 5], JPY: [5, 1, 4, 2, 3, 1, 6] };
    const { root, swap } = mount({ trend: (_, to) => days[to] ?? [1, 2] });
    const path = root.querySelector("path")!;
    const end = root.querySelector("circle")!;
    const shape = (currency: string) => trendPath(trendPoints(days[currency]!, 96, 40));
    path.setAttribute("d", shape("USD"));
    swap.destroy();
    const again = attachCurrencySwap(root, { rate: () => 2, trend: (_, to) => days[to]! });
    detach = () => again.destroy();
    /** The height of the line at five places, whatever the number of days. */
    const heights = () => {
      const places = [...path.getAttribute("d")!.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((match) => [Number(match[1]), Number(match[2])] as const);
      return [4, 27, 50, 73, 92].map((x) => {
        const next = Math.max(
          1,
          places.findIndex((place) => place[0] >= x),
        );
        const [a, b] = [places[next - 1]!, places[next]!];
        return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
      });
    };
    const frames: { t: number; y: number[] }[] = [];
    let isOn = true;
    const note = (t: number) => {
      frames.push({ t, y: heights() });
      expect(Number(end.getAttribute("cy"))).toBeCloseTo(heights()[4]!, 1);
      if (isOn) requestAnimationFrame(note);
    };
    end.setAttribute("cy", String(heights()[4]));
    note(performance.now());
    again.pick("JPY");
    await sleep(400);
    expect(path.getAttribute("d")).not.toBe(shape("JPY"));
    again.pick("USD");
    await sleep(1300);
    isOn = false;
    expect(path.getAttribute("d")).toBe(shape("USD"));
    // It never leaps, and it did go towards the other pair.
    const moved = frames.slice(1).map((frame, i) => Math.max(...frame.y.map((y, k) => Math.abs(y - frames[i]!.y[k]!))) / Math.max(16, frame.t - frames[i]!.t));
    expect(Math.max(...moved)).toBeLessThan(0.45);
    expect(Math.max(...frames.map(({ y }) => Math.abs(y[0]! - frames[0]!.y[0]!)))).toBeGreaterThan(3);
  });

  it("shows what the app sets without a report", async () => {
    const { swap, reports, text } = mount();
    swap.show({ from: "USD", to: "EUR", amount: 1000 });
    expect(swap.value).toEqual({ from: "USD", to: "EUR", amount: 1000 });
    expect(swap.received).toBe(921);
    swap.show({ from: "GBP", to: "JPY", amount: 200 });
    expect(swap.received).toBe(388);
    await sleep(1200);
    expect(text("GBP")).toBe("2.00");
    expect(reports).toEqual([]);
  });
});

describe("what an app draws", () => {
  it("chooses the currency that is paid: the other side keeps its amount", () => {
    const { swap, reports } = mount();
    swap.pick("GBP", "pay");
    expect(swap.value).toEqual({ from: "GBP", to: "USD", amount: 21030 });
    expect(swap.received).toBe(27150);
    swap.pick("USD", "pay");
    expect(swap.value).toEqual({ from: "USD", to: "GBP", amount: 27150 });
    expect(reports).toHaveLength(2);
  });

  it("sets an amount on either side, also in the field that is typed in", () => {
    const { swap, of, reports } = mount();
    const field = of("EUR").querySelector("input")!;
    field.focus();
    swap.setAmount(120000);
    expect(field.value).toBe("1200");
    expect(reports.at(-1)).toEqual([{ from: "EUR", to: "USD", amount: 120000 }, 130320]);
    swap.setAmount(10000, "get");
    expect(reports.at(-1)).toEqual([{ from: "EUR", to: "USD", amount: 9208 }, 10000]);
  });

  it("turns a picture over and says when it can change, and tells what it shows before the report", async () => {
    const calls: string[] = [];
    const { swap, of } = mount({
      onFace: (side, currency) => {
        calls.push(`face ${currency}`);
        side.querySelector("[data-currency-face]")!.innerHTML = `<b>${currency}</b>`;
      },
      onView: ({ value, received, isTurned }) => calls.push(`${value.from} ${value.to} ${value.amount} ${received} ${isTurned}`),
      onChange: () => calls.push("report"),
    });
    const coin = of("USD").querySelector<HTMLElement>("[data-currency-coin]")!;
    coin.dataset.currencyFace = "";
    coin.innerHTML = "<b>USD</b>";
    swap.pick("JPY");
    expect(calls).toEqual(["EUR JPY 25000 40850 false", "report"]);
    expect(coin.innerHTML).toBe("<b>USD</b>");
    await sleep(300);
    expect(calls[2]).toBe("face JPY");
    expect(coin.innerHTML).toBe("<b>JPY</b>");
    swap.swap();
    expect(calls.slice(3)).toEqual(["JPY EUR 40850 25000 true", "report"]);
  });

  it("leaves what stands between the sides where it is", async () => {
    const { swap, root, boxes } = mount();
    const between = document.createElement("p");
    root.querySelector("[data-currency-turn]")!.replaceWith(between);
    swap.swap();
    await sleep(1100);
    expect(boxes().map((box) => box.dataset.currencySide)).toEqual(["USD", "EUR"]);
    expect(between.previousElementSibling).toBe(boxes()[0]);
    expect(between.nextElementSibling).toBe(boxes()[1]);
  });

  it("works without most of its parts", async () => {
    host = document.createElement("div");
    host.innerHTML = `<div data-currency-swap><div data-currency-sides style="display:grid"><div data-currency-side="EUR">a</div><div data-currency-side="USD">b</div></div></div><div data-currency-swap></div>`;
    document.body.append(host);
    for (const root of host.querySelectorAll<HTMLElement>(":scope > *")) {
      const swap = attachCurrencySwap(root, { rate: () => 2, value: { from: "EUR", to: "USD", amount: 500 } });
      expect(swap.received).toBe(1000);
      swap.swap();
      swap.pick("JPY");
      swap.refresh();
      // Twice as much both ways, so what is paid is half of the 500 that were typed.
      expect(swap.value).toEqual({ from: "USD", to: "JPY", amount: 250 });
      await sleep(900);
      swap.destroy();
    }
  });
});

describe("rate", () => {
  it("has as many decimals as it needs", () => {
    expect([formatRate(1.086), formatRate(0.02213), formatRate(1234.5), formatRate(1.5, "de-DE")]).toEqual(["1.0860", "0.02213", "1,234.50", "1,5000"]);
    expect(trendPath(trendPoints([], 96, 40))).toBe("");
    expect(trendPoints([5, 5], 96, 40)).toEqual([
      [4, 20],
      [92, 20],
    ]);
  });

  it("is held, gets a new one, says when there is none and tries again", async () => {
    host = document.createElement("div");
    host.innerHTML = `<p>Held</p><svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="12"/></svg>`;
    document.body.append(host);
    const ticks: number[] = [];
    const states: string[] = [];
    let isOffline = false;
    const onExpire = vi.fn(async () => {
      await sleep(50);
      if (isOffline) throw new Error("offline");
    });
    const hold = attachRateHold(
      host,
      { seconds: 2, onExpire, onTick: (left) => ticks.push(left), onStateChange: (state) => states.push(state) },
      host.querySelector("circle"),
    );
    detach = () => hold.destroy();
    await sleep(1000);
    const offset = parseFloat(getComputedStyle(host.querySelector("circle")!).strokeDashoffset);
    expect(offset).toBeGreaterThan(25);
    expect(offset).toBeLessThan(50);
    await sleep(1300);
    expect(ticks).toEqual([1, 0, 2]);
    expect(states).toEqual(["loading", "held"]);
    isOffline = true;
    await sleep(2100);
    expect(hold.state).toBe("failed");
    isOffline = false;
    hold.renew();
    await sleep(100);
    expect(hold.state).toBe("held");
    expect(onExpire).toHaveBeenCalledTimes(3);
  });
});
