// The parts of PriceRange, DeliveryPicker, CurrencySwap and OrderBook with content of an app inside, in Chromium: what an app draws
// stays, follows the state and never costs the behaviour. The behaviour alone: `<name>.browser.test.tsx`.
import { signal } from "@rivetjs/reactivity";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CurrencySwap, useCurrencySwap } from "../../ui/src/components/currency-swap/index.ts";
import { DeliveryPicker, useDeliveryPicker } from "../../ui/src/components/delivery-picker/index.ts";
import type { DeliveryValue, DeliveryWay } from "../../ui/src/components/delivery-picker/index.ts";
import { OrderBook, useOrderBook } from "../../ui/src/components/order-book/index.ts";
import type { BookLevel } from "../../ui/src/components/order-book/index.ts";
import { PriceRange, usePriceRange } from "../../ui/src/components/price-range/index.ts";
import type { PriceRangeValue } from "../../ui/src/components/price-range/index.ts";

const q = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const text = (selector: string) => q(selector)?.textContent;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const show = async (page: () => unknown) => {
  render(() => <div style={{ width: "360px" }}>{page() as never}</div>);
  await flush();
};
/** Pixels from the top left corner of `box`. */
const finger = (target: EventTarget, type: string, box: Element, x: number, y: number) => {
  const { left, top } = box.getBoundingClientRect();
  const init = { bubbles: true, cancelable: true, clientX: left + x, clientY: top + y, pointerId: 1, isPrimary: true, pointerType: "touch" };
  target.dispatchEvent(new PointerEvent(type, { ...init, buttons: type === "pointerup" ? 0 : 1 }));
};
const type = (input: HTMLInputElement, value: string, key = "Enter") => {
  input.focus();
  input.value = value;
  input.dispatchEvent(new InputEvent("input", { bubbles: true }));
  input.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
};

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await flush();
  document.body.replaceChildren();
});

describe("PriceRange", () => {
  const values = [900, 1200, 1800, 2400, 5900, 12900];

  it("works with the parts an app keeps, in its order, and gives it the numbers", async () => {
    const value = signal<PriceRangeValue>([null, 2000]);
    const counts: number[] = [];
    const pressed = vi.fn();
    const hasGraph = signal(false);
    const Tools = () => {
      const range = usePriceRange();
      return (
        <p>
          <b id="sum">{`${range.from()} to ${range.to()}, ${range.count()} ${range.isFull()} ${range.isEmpty()}`}</b>
          <button id="clear" onClick={range.clear} />
          <button id="near" onClick={range.nearest} />
        </p>
      );
    };
    await show(() => (
      <PriceRange currency="EUR" locale="en-US" max={15000} value={value} values={values} onCountChange={(count) => counts.push(count)}>
        <PriceRange.Action onPress={pressed}>{(state) => <span id="own">{state.isEmpty() ? "none" : `${state.count()} shoes`}</span>}</PriceRange.Action>
        <PriceRange.Field end="to">
          <i>To</i>
          <PriceRange.Input id="to" />
        </PriceRange.Field>
        <Tools />
        <PriceRange.Count />
        {hasGraph() && <PriceRange.Graph handle={(state) => <em id={`tip-${state.end}`}>{`${state.price()} ${state.isHeld()}`}</em>} />}
      </PriceRange>
    ));
    expect(text("#sum")).toBe("€0 to €20, 3 false false");
    expect(text("#own")).toBe("3 shoes");
    type(q<HTMLInputElement>("#to"), "30");
    await flush();
    expect(value()).toEqual([null, 3000]);
    expect(text("#sum")).toBe("€0 to €30, 4 false false");
    expect(text("#own")).toBe("4 shoes");
    expect(text("[data-price-show]")).toBe("Show 4 products");
    expect(counts).toEqual([4]);
    q("#to").blur();
    q("#clear").click();
    await sleep(700);
    expect(text("#sum")).toBe("€0 to €150+, 6 true false");
    expect(q<HTMLInputElement>("#to").value).toBe("150+");
    value.set([6000, 7000]);
    await vi.waitFor(() => expect(text("#own")).toBe("none"));
    q("#near").click();
    await vi.waitFor(() => expect(text("#own")).toBe("1 shoes"));
    // A graph that comes later is taken over, and the content of its handles goes with the finger.
    hasGraph.set(true);
    await flush();
    const graph = q("[data-price-graph]");
    graph.style.cssText += "position:relative;height:180px;width:360px";
    q("[data-price-plot]").style.cssText = "position:absolute;inset:0 14px 26px";
    for (const svg of graph.querySelectorAll("svg")) svg.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    value.set([3000, 9000]);
    await sleep(900);
    const tip = q("#tip-from");
    expect(tip.textContent).toBe("€30 false");
    const at = 14 + (3000 / 15000) * 332;
    finger(graph, "pointerdown", graph, at, 100);
    finger(window, "pointermove", graph, at - 7, 100);
    finger(window, "pointermove", graph, at - 50, 100);
    await flush();
    expect(q("#tip-from")).toBe(tip);
    expect(tip.textContent).toMatch(/^€1\d true$/);
    expect(text("#tip-to")).toBe("€90 false");
    finger(window, "pointerup", graph, at - 50, 100);
    await vi.waitFor(() => expect(tip.textContent).toMatch(/false$/));
  });

  it("runs a handler of an app first and keeps ours when it says so", async () => {
    const order: string[] = [];
    await show(() => (
      <PriceRange defaultValue={[1000, 2000]} max={15000} values={values} onChange={() => order.push("changed")}>
        <PriceRange.Fields style={{ color: "rgb(1, 2, 3)" }}>
          <PriceRange.ClearButton onPress={() => order.push("mine")}>Every price</PriceRange.ClearButton>
        </PriceRange.Fields>
      </PriceRange>
    ));
    expect(text("[data-price-clear]")).toBe("Every price");
    expect(getComputedStyle(q("[data-slot=price-range-fields]")).color).toBe("rgb(1, 2, 3)");
    expect(q("[data-slot=price-range-fields]").style.getPropertyValue("--price-range-room")).toBe("4");
    q("[data-price-clear]").click();
    await flush();
    expect(order).toEqual(["mine", "changed"]);
    expect(q("[data-price-clear]").inert).toBe(true);
  });
});

describe("DeliveryPicker", () => {
  const DATES = ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31"];
  const door: DeliveryWay = {
    id: "door",
    label: "Door",
    days: DATES.map((date, i) => ({ date, price: 490 - i * 100, isClosed: i === 2 })),
    options: [
      { id: "noon", label: "12 to 17" },
      { id: "evening", label: "18 to 21", extra: 200 },
    ],
  };
  const shop: DeliveryWay = { ...door, id: "shop", label: "Shop", options: [{ id: "corner", label: "Corner", detail: "4 min" }] };

  it("draws a day and an option of an app, which follow the choice and stay the same elements", async () => {
    const value = signal<DeliveryValue>({ way: "door", date: DATES[0]!, option: "noon" });
    const followed = vi.fn();
    const Total = () => {
      const { cost, summary, chooseDay, options } = useDeliveryPicker();
      return (
        <button id="total" onClick={() => chooseDay(DATES[0]!)}>
          {`${summary()} | ${cost()} | ${options().length}`}
        </button>
      );
    };
    await show(() => (
      <DeliveryPicker currency="EUR" locale="en-US" value={value} ways={[door, shop]}>
        <Total />
        <DeliveryPicker.Ways>{(way) => <b class="way">{`to ${way().label}`}</b>}</DeliveryPicker.Ways>
        <DeliveryPicker.Days>
          {(day) => (
            <DeliveryPicker.Day day={day()}>
              {(state) => (
                <>
                  {state.defaultChildren()}
                  <i class="face">{`${state.index()} ${state.price()} ${state.isChosen()} ${state.isOpen()}`}</i>
                </>
              )}
            </DeliveryPicker.Day>
          )}
        </DeliveryPicker.Days>
        <DeliveryPicker.Options>
          {(option) => (
            <DeliveryPicker.Option option={option()}>
              {(state) => (
                <>
                  <b class="name">{`${state.label()} ${state.isChosen()}`}</b>
                  <button class="map" onClick={followed} />
                </>
              )}
            </DeliveryPicker.Option>
          )}
        </DeliveryPicker.Options>
        <DeliveryPicker.Summary>{(state) => <u id="own">{state.price()}</u>}</DeliveryPicker.Summary>
      </DeliveryPicker>
    ));
    const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
    const faces = all(".face");
    const days = q("[data-delivery-days]");
    const track = days.firstElementChild as HTMLElement;
    track.style.cssText = "display:grid;grid-template-columns:repeat(4,1fr);height:80px";
    expect(all(".way").map((element) => element.textContent)).toEqual(["to Door", "to Shop"]);
    expect(faces.map((element) => element.textContent)).toEqual(["0 4.90 true true", "1 3.90 false true", "2 – false false", "3 1.90 false true"]);
    finger(days, "pointerdown", days, 40, 20);
    finger(window, "pointermove", days, 50, 20);
    finger(window, "pointermove", days, 340, 20);
    finger(window, "pointerup", days, 340, 20);
    await flush();
    expect(value().date).toBe(DATES[3]);
    expect(all(".face")).toEqual(faces);
    expect(faces[3]!.textContent).toBe("3 1.90 true true");
    expect(faces[0]!.textContent).toBe("0 4.90 false true");
    expect(text("#own")).toBe("190");
    expect(text("#total")).toContain("Thursday, Dec 31, 12 to 17 | €1.90 | 2");
    // A button in an option is pressed, and the option is not chosen.
    all(".map")[1]!.click();
    expect(followed).toHaveBeenCalledOnce();
    expect(value().option).toBe("noon");
    all("[data-delivery-option]")[1]!.click();
    await flush();
    expect(all(".name").map((element) => element.textContent)).toEqual(["12 to 17 false", "18 to 21 true"]);
    q("#total").click();
    await flush();
    expect(value().date).toBe(DATES[0]);
    value.set({ way: "shop", date: DATES[1]!, option: "corner" });
    await flush();
    expect(all(".name")[0]!.textContent).toBe("Corner true");
    expect(text("#total")).toContain("Corner | €3.90 | 1");
  });

  it("goes on when the days are drawn again, and with a goal that comes later", async () => {
    const hasDays = signal(true);
    const goal = signal<number | undefined>(undefined);
    const seen: DeliveryValue[] = [];
    await show(() => (
      <>
        <DeliveryPicker class="first" defaultValue={{ option: "noon" }} ways={[door]} onChange={(value) => seen.push(value)}>
          {hasDays() && <DeliveryPicker.Days />}
          <DeliveryPicker.Options />
        </DeliveryPicker>
        <DeliveryPicker class="second" goal={goal()} spent={1000} ways={[door]} />
      </>
    ));
    const radios = () => [...document.querySelectorAll<HTMLInputElement>(".first [data-delivery-day] input")];
    radios()[1]!.click();
    hasDays.set(false);
    await flush();
    document.querySelectorAll<HTMLElement>(".first [data-delivery-option]")[1]!.click();
    hasDays.set(true);
    await flush();
    expect(radios()[1]!.checked).toBe(true);
    radios()[3]!.click();
    expect(seen.map(({ date, option }) => `${date.slice(-2)} ${option}`)).toEqual(["29 noon", "29 evening", "31 evening"]);
    expect(q(".second [data-delivery-goal]")).toBeNull();
    goal.set(5000);
    await flush();
    expect(text(".second [data-delivery-goal-text]")).toBe("$40.00 to free delivery");
  });
});

describe("CurrencySwap", () => {
  const EURO: Record<string, number> = { EUR: 1, USD: 1.25, GBP: 0.8, JPY: 160 };
  const rate = (from: string, to: string) => EURO[to]! / EURO[from]!;
  const turn = () => q("[data-currency-turn]").click();

  it("marks the currency that is received when the list changes", async () => {
    const currencies = signal(["USD", "GBP"]);
    await show(() => <CurrencySwap currencies={currencies()} defaultValue={{ from: "EUR", to: "USD", amount: 10000 }} rate={rate} />);
    q("[data-currency-pick='GBP']").click();
    await flush();
    currencies.set(["USD", "GBP", "JPY"]);
    await flush();
    const marked = [...document.querySelectorAll("[data-currency-pick][aria-pressed='true']")].map((element) => element.textContent);
    expect(marked).toEqual(["GBP"]);
  });

  it("keeps the turned arrows when the app changes its style", async () => {
    const width = signal("300px");
    await show(() => <CurrencySwap rate={rate} style={{ width: width() }} />);
    turn();
    width.set("320px");
    await flush();
    expect(q("[data-currency-swap]").style.width).toBe("320px");
    expect(q("[data-currency-swap]").style.getPropertyValue("--currency-swap-turns")).toBe("1");
  });

  it("draws a balance, a flag and a sentence of an app, which follow the sides", async () => {
    const value = signal({ from: "EUR", to: "USD", amount: 10000 });
    const balance: Record<string, number> = { EUR: 120000, USD: 50000, GBP: 700 };
    const Tools = () => {
      const { value: now, received, rate: by, pick } = useCurrencySwap();
      return (
        <button id="tools" onClick={() => pick("GBP", "pay")}>
          {`${now().from} ${now().amount} ${now().to} ${received()} ${by()}`}
        </button>
      );
    };
    await show(() => (
      <CurrencySwap locale="en-US" rate={rate} value={value}>
        <Tools />
        <CurrencySwap.Sides>
          {(["pay", "get"] as const).map((role) => (
            <CurrencySwap.Side role={role}>
              {(side) => (
                <>
                  {side.defaultChildren()}
                  {side.role() === "pay" && (
                    <button class="max" onClick={() => side.setAmount(balance[side.currency()]!)}>
                      {`Max ${side.currency()} ${side.text()}`}
                    </button>
                  )}
                </>
              )}
            </CurrencySwap.Side>
          ))}
          <CurrencySwap.Turn>
            <i id="arrows" />
          </CurrencySwap.Turn>
        </CurrencySwap.Sides>
        <CurrencySwap.Rate>
          <CurrencySwap.Quote>{(state) => <u id="own">{`${state.text()} / ${state.rate()}`}</u>}</CurrencySwap.Quote>
        </CurrencySwap.Rate>
      </CurrencySwap>
    ));
    expect(text("#tools")).toBe("EUR 10000 USD 12500 1.25");
    expect(text("#own")).toBe("1 EUR = 1.2500 USD / 1.25");
    q(".max").click();
    await flush();
    expect(value()).toEqual({ from: "EUR", to: "USD", amount: 120000 });
    expect(text(".max")).toBe("Max EUR 1,200.00");
    for (const [from, amount] of [
      ["USD", 50000],
      ["EUR", 120000],
      ["USD", 50000],
    ] as const) {
      turn();
      await sleep(1000);
      expect(document.querySelectorAll(".max")).toHaveLength(1);
      expect(q("[data-role='pay']").dataset.currencySide).toBe(from);
      expect(q("[data-role='pay'] .max")).not.toBeNull();
      q(".max").click();
      await flush();
      expect(value()).toMatchObject({ from, amount });
    }
    expect(text("#own")).toBe("1 USD = 0.8000 EUR / 0.8");
    q("#tools").click();
    await flush();
    expect(value()).toEqual({ from: "GBP", to: "EUR", amount: 32000 });
    expect(text("#tools")).toBe("GBP 32000 EUR 40000 1.25");
  });

  it("changes a flag behind the coin that turns over, and takes a picker in place of the letters", async () => {
    await show(() => (
      <CurrencySwap defaultValue={{ from: "EUR", to: "USD", amount: 10000 }} rate={rate}>
        <CurrencySwap.Sides>
          <CurrencySwap.Side role="pay" />
          <CurrencySwap.Side role="get">
            {(side) => (
              <>
                <CurrencySwap.Currency>
                  <CurrencySwap.Coin>{(currency) => <img alt="" class="flag" title={currency()} />}</CurrencySwap.Coin>
                  <select class="picker" value={side.currency()} onChange={(event) => side.pick(event.currentTarget.value)}>
                    <option>USD</option>
                    <option>GBP</option>
                    <option>JPY</option>
                  </select>
                </CurrencySwap.Currency>
                <CurrencySwap.Amount />
              </>
            )}
          </CurrencySwap.Side>
        </CurrencySwap.Sides>
      </CurrencySwap>
    ));
    const picker = q<HTMLSelectElement>(".picker");
    const flag = q<HTMLImageElement>(".flag");
    expect(picker.closest("[aria-hidden]")).toBeNull();
    picker.value = "JPY";
    picker.dispatchEvent(new Event("change", { bubbles: true }));
    expect(flag.title).toBe("USD");
    await sleep(400);
    expect(q(".flag")).toBe(flag);
    expect(flag.title).toBe("JPY");
    await sleep(1000);
    expect(q("[data-role='get'] [data-currency-text]").textContent).toBe("16,000");
  });

  it("says that the rate is no longer held, and goes on when the sides are drawn again", async () => {
    const states: string[] = [];
    const hasSides = signal(true);
    let isBroken = true;
    const Confirm = () => {
      const { hold, swap } = useCurrencySwap();
      return (
        <>
          <button id="confirm" disabled={hold.state() !== "held"} />
          <button id="again" onClick={() => hold.renew()} />
          <button id="swap" onClick={swap} />
        </>
      );
    };
    await show(() => (
      <CurrencySwap
        defaultValue={{ from: "EUR", to: "USD", amount: 10000 }}
        holdFor={1}
        rate={rate}
        onExpire={() => (isBroken ? Promise.reject(new Error("offline")) : undefined)}
        onHoldChange={(state) => states.push(state)}
      >
        {hasSides() && (
          <CurrencySwap.Sides>
            <CurrencySwap.Side role="pay" />
            <CurrencySwap.Side role="get" />
          </CurrencySwap.Sides>
        )}
        <CurrencySwap.Hold />
        <Confirm />
      </CurrencySwap>
    ));
    q("#swap").click();
    await sleep(1300);
    expect(states).toEqual(["loading", "failed"]);
    expect(q<HTMLButtonElement>("#confirm").disabled).toBe(true);
    isBroken = false;
    q("#again").click();
    await sleep(50);
    expect(states).toEqual(["loading", "failed", "loading", "held"]);
    expect(q<HTMLButtonElement>("#confirm").disabled).toBe(false);
    hasSides.set(false);
    await flush();
    hasSides.set(true);
    await flush();
    const roles = () => [...document.querySelectorAll<HTMLElement>("[data-currency-side]")].map((side) => `${side.dataset.role} ${side.dataset.currencySide}`);
    expect(roles()).toEqual(["pay USD", "get EUR"]);
    q("#swap").click();
    await sleep(1000);
    expect(roles()).toEqual(["pay EUR", "get USD"]);
  });
});

describe("OrderBook", () => {
  const book = (from: number, by: number, amount = 10): BookLevel[] => [0, 1, 2, 3].map((i) => ({ price: from + by * i, amount: amount * (i + 1) }));
  const rows = () => [...document.querySelectorAll<HTMLElement>("[data-book-level]:not([aria-hidden])")];

  it("draws a book that was empty at first", async () => {
    const asks = signal<BookLevel[]>([]);
    const bids = signal<BookLevel[]>([]);
    await show(() => <OrderBook asks={asks()} bids={bids()} levels={2} locale="en-US" />);
    await sleep(100);
    expect(rows()).toHaveLength(0);
    asks.set(book(102, 1));
    bids.set(book(100, -1));
    await sleep(100);
    expect(rows().map((row) => row.dataset.bookLevel)).toEqual(["ask 103", "ask 102", "bid 100", "bid 99"]);
    expect(rows()[1]!.textContent).toBe("102.0010");
    expect(rows()[1]!.dataset.side).toBe("ask");
    expect(rows()[1]!.style.opacity).toBe("");
  });

  it("writes prices again when their digits change", async () => {
    const digits = signal(2);
    await show(() => <OrderBook asks={book(102, 1)} bids={book(100, -1)} digits={digits()} levels={1} locale="en-US" />);
    await sleep(100);
    digits.set(0);
    await sleep(700);
    expect([...document.querySelectorAll("[data-book-price]")].map((price) => price.textContent)).toEqual(["102", "100"]);
    expect(text("[data-book-middle]")).toContain("101");
  });

  it("leaves a slider of an app alone", async () => {
    await show(() => (
      <OrderBook asks={book(102, 1)} bids={book(100, -1)} label={<input class="zoom" max="9" min="0" type="range" value="4" />} levels={2} locale="en-US" />
    ));
    await sleep(100);
    const slider = q<HTMLInputElement>(".zoom");
    slider.value = "7";
    slider.dispatchEvent(new InputEvent("input", { bubbles: true }));
    q("[data-book-ladder]").dispatchEvent(
      new MouseEvent("click", { bubbles: true, clientX: 60, clientY: q("[data-book-ladder]").getBoundingClientRect().top + 30 }),
    );
    await sleep(100);
    expect(slider.value).toBe("7");
    expect(q<HTMLInputElement>("[data-book-input]").value).toBe("1");
  });

  it("draws rows, the middle and the pause button of an app, which follow the book", async () => {
    const asks = signal(book(102, 1));
    const bids = signal(book(100, -1));
    const isPaused = signal(false);
    const picks: number[] = [];
    const Foot = () => {
      const { gap, isPaused: isStill, middle, order, setPaused } = useOrderBook();
      return <button id="foot" onClick={() => setPaused(!isStill())}>{`${middle()} ${gap()} ${order()?.amount ?? "-"} ${isStill()}`}</button>;
    };
    const Levels = (props: { side: "ask" | "bid" }) => (
      <OrderBook.Levels side={props.side}>
        {(row) => (
          <OrderBook.Row class="mine" row={row()}>
            {(state) => (
              <>
                <OrderBook.RowPrice />
                <OrderBook.RowAmount />
                <u class="total">{`${state.total()} ${state.isReached()}`}</u>
                <button class="take" onClick={state.pick} />
              </>
            )}
          </OrderBook.Row>
        )}
      </OrderBook.Levels>
    );
    await show(() => (
      <OrderBook asks={asks()} bids={bids()} isPaused={isPaused} levels={2} locale="en-US" onPick={(order) => picks.push(order.amount)}>
        <OrderBook.Ladder>
          <OrderBook.Titles>
            <span role="columnheader">Total</span>
          </OrderBook.Titles>
          <Levels side="ask" />
          <OrderBook.Middle>{(state) => <b id="middle">{`${state.price()} ${state.gap()} ${state.order()?.side ?? "none"}`}</b>}</OrderBook.Middle>
          <Levels side="bid" />
        </OrderBook.Ladder>
        <Foot />
      </OrderBook>
    ));
    await sleep(100);
    const totals = () => rows().map((row) => row.querySelector(".total")!.textContent);
    expect(totals()).toEqual(["30 false", "10 false", "10 false", "30 false"]);
    expect(text("#middle")).toBe("101.00 2.00 none");
    const best = rows()[1]!;
    for (let i = 1; i <= 50; i++) {
      asks.set(book(102, 1, 10 + i));
      await sleep(10);
    }
    await sleep(50);
    expect(rows()[1]).toBe(best);
    expect(totals()).toEqual(["180 false", "60 false", "10 false", "30 false"]);
    expect(best.querySelector("[data-book-amount]")!.textContent).toBe("60");
    asks.set(asks().slice(1));
    await sleep(500);
    expect(rows().map((row) => row.dataset.bookLevel)).toEqual(["ask 104", "ask 103", "bid 100", "bid 99"]);
    expect(document.querySelectorAll(".mine")).toHaveLength(4);
    expect(rows()[1]!.style.transform).toBe("translateY(25px)");
    rows()[3]!.querySelector<HTMLElement>(".take")!.click();
    await flush();
    expect(picks).toEqual([30]);
    expect(totals()).toEqual(["300 false", "120 false", "10 true", "30 true"]);
    expect(text("#middle")).toBe("101.50 3.00 sell");
    expect(text("#foot")).toBe("101.5 3 30 false");
    q("#foot").click();
    await flush();
    expect(isPaused()).toBe(true);
    asks.set(book(102, 1));
    await sleep(100);
    expect(text("#middle")).toBe("101.50 3.00 sell");
  });
});
