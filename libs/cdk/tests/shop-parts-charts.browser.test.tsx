// The parts of the ui charts of money with content of an app inside, in Chromium: what an app draws stays, follows the state and never
// costs the behaviour. The behaviour alone: `<name>.browser.test.tsx`. The other shop components: `shop-parts.browser.test.tsx`.
import { signal } from "@rivetjs/reactivity";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CandleChart, useCandleChart } from "../../ui/src/components/candle-chart/index.ts";
import { CashflowLine, useCashflowLine } from "../../ui/src/components/cashflow-line/index.ts";
import type { CashflowItem } from "../../ui/src/components/cashflow-line/index.ts";
import { ScrubChart, useScrubChart } from "../../ui/src/components/scrub-chart/index.ts";

const q = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const text = (selector: string) => q(selector)?.textContent;
const show = async (page: () => unknown) => {
  render(() => <div style={{ width: "360px" }}>{page() as never}</div>);
  await flush();
};
/** Percent of the width and pixels from the top of `box`. */
const pointer = (target: EventTarget, type: string, box: Element, x: number, y: number, init: PointerEventInit = {}) => {
  const { left, top, width } = box.getBoundingClientRect();
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: left + (width * x) / 100,
      clientY: top + y,
      pointerId: 1,
      isPrimary: true,
      buttons: 0,
      pointerType: "mouse",
      ...init,
    }),
  );
};

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await flush();
  document.body.replaceChildren();
});

describe("ScrubChart", () => {
  const WEEK = [100, 110, 90, 120, 130].map((value, i) => ({ label: ["Mon", "Tue", "Wed", "Thu", "Fri"][i]!, value }));

  it("draws parts of an app in its order, with numbers of its own", async () => {
    const High = () => {
      const { to, direction } = useScrubChart();
      return <i id="high">{`${to()?.value} ${direction()}`}</i>;
    };
    await show(() => (
      <ScrubChart aria-label="Price" data={WEEK} formatValue={(value) => `$${value}`}>
        <ScrubChart.Plot />
        <High />
        <ScrubChart.Readout>
          {(chart) => (
            <>
              <ScrubChart.Value>{chart.from()?.value}</ScrubChart.Value>
              <ScrubChart.Change icon={(state) => <b id="icon">{state.direction() < 0 ? "less" : "more"}</b>} />
            </>
          )}
        </ScrubChart.Readout>
      </ScrubChart>
    ));
    expect([...q("[data-scrub-chart]").children].map((child) => child.id || (child as HTMLElement).dataset.slot)).toEqual([
      "scrub-chart-plot",
      "high",
      "scrub-chart-readout",
    ]);
    expect(q("[data-slot=scrub-chart-readout]").hasAttribute("aria-hidden")).toBe(false);
    expect([text("#high"), text("#icon"), text("[data-slot=scrub-chart-value]")]).toEqual(["130 1", "more", "100"]);
    const plot = q("[data-scrub-plot]");
    pointer(plot, "pointermove", plot, 50, 40);
    await flush();
    expect([text("#high"), text("#icon"), text("[data-slot=scrub-chart-change] bdi")]).toEqual(["90 -1", "less", "-10%"]);
    expect(() => render(() => <ScrubChart.Value />)).toThrow("ScrubChart.Value outside ScrubChart");
  });

  it("keeps the button on a point, and words that go with the finger stay in the box", async () => {
    const clicked = vi.fn();
    const data = signal(WEEK);
    await show(() => (
      <ScrubChart aria-label="Price" data={data()} style={{ width: "300px" }}>
        <ScrubChart.Plot>
          <ScrubChart.Point index={3}>
            <button id="note" onClick={clicked}>
              Bought
            </button>
          </ScrubChart.Point>
          <ScrubChart.Tip>{(chart) => <span id="tip">{`${chart.label()} ${chart.value()}`}</span>}</ScrubChart.Tip>
        </ScrubChart.Plot>
      </ScrubChart>
    ));
    const plot = q("[data-scrub-plot]");
    const note = q("#note");
    const box = plot.getBoundingClientRect();
    const { left, width } = note.getBoundingClientRect();
    expect(Math.round(((left + width / 2 - box.left) / box.width) * 100)).toBe(75);
    pointer(note, "pointerdown", plot, 75, 40, { buttons: 1 });
    pointer(window, "pointermove", plot, 20, 40, { buttons: 1 });
    pointer(window, "pointerup", plot, 20, 40);
    note.click();
    expect(clicked).toHaveBeenCalledOnce();
    expect(q("[data-scrub-chart]").hasAttribute("data-reading")).toBe(false);
    for (const [x, words] of [
      [1, "Mon 100"],
      [50, "Wed 90"],
      [99, "Fri 130"],
    ] as const) {
      pointer(plot, "pointermove", plot, x, 40);
      await flush();
      await new Promise((resolve) => setTimeout(resolve, 400));
      expect(text("#tip")).toBe(words);
      const tip = q("[data-slot=scrub-chart-tip]").getBoundingClientRect();
      expect(tip.left).toBeGreaterThanOrEqual(box.left - 0.5);
      expect(tip.right).toBeLessThanOrEqual(box.right + 0.5);
      expect(tip.bottom).toBeLessThan(box.top);
      if (x === 50) expect(Math.abs(tip.left + tip.width / 2 - box.left - box.width / 2)).toBeLessThan(1);
    }
    expect(q("#note")).toBe(note);
    data.set(WEEK.slice(0, 3));
    await flush();
    expect(q("[data-slot=scrub-chart-point]").hidden).toBe(true);
  });

  it("reads again in a plot that was away", async () => {
    const isOpen = signal(true);
    const seen = vi.fn();
    await show(() => (
      <ScrubChart aria-label="Price" data={WEEK} onScrub={seen}>
        <ScrubChart.Readout />
        {isOpen() ? <ScrubChart.Plot /> : null}
      </ScrubChart>
    ));
    const read = (x: number) => pointer(q("[data-scrub-plot]"), "pointermove", q("[data-scrub-plot]"), x, 40);
    read(1);
    expect(seen).toHaveBeenLastCalledWith({ index: 0 });
    isOpen.set(false);
    await flush();
    expect(seen).toHaveBeenLastCalledWith(null);
    expect(text("[data-slot=scrub-chart-value]")).toBe("130");
    isOpen.set(true);
    await flush();
    read(50);
    expect(seen).toHaveBeenLastCalledWith({ index: 2 });
    expect(q("[data-scrub-mark=to]").style.transform).toContain("translate3d(180px");
  });
});

describe("CashflowLine", () => {
  const BILLS: CashflowItem[] = [
    { id: "rent", name: "Rent", amount: -95000, date: "2026-12-15" },
    { id: "gifts", name: "Gifts", amount: -16000, date: "2026-12-23" },
    { id: "pay", name: "Salary", amount: 210000, date: "2026-12-27", isFixed: true },
  ];
  const MONTH = { balance: 135000, daily: 1300, start: "2026-12-01", today: "2026-12-12" };
  const bill = (id: string) => q(`[data-cashflow-item="${id}"]`);
  const down = { buttons: 1, pointerType: "touch" };
  const middle = (id: string) => {
    const at = bill(id).getBoundingClientRect();
    return at.left + at.width / 2 - q("[data-cashflow-field]").getBoundingClientRect().left;
  };
  const key = (element: Element, name: string) => element.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));

  it("draws a bill of an app, which is pressed or dragged, with words that follow", async () => {
    const pressed: string[] = [];
    const plans: (string | undefined)[] = [];
    const Safe = () => {
      const { plan, dates } = useCashflowLine();
      return <i id="safe">{`${plan().outOn} ${dates()["rent"]}`}</i>;
    };
    await show(() => (
      <CashflowLine {...MONTH} items={BILLS} onPlanChange={(plan) => plans.push(plan.lowest.date)} style={{ color: "red" }}>
        <CashflowLine.Field>
          <CashflowLine.Items>
            {(item) => (
              <CashflowLine.Item item={item()} onPress={() => pressed.push(item().id)}>
                {(state) => (
                  <>
                    {state.defaultChildren()}
                    <b>{`${state.day()}${state.isDragging() ? " held" : ""}`}</b>
                  </>
                )}
              </CashflowLine.Item>
            )}
          </CashflowLine.Items>
          <CashflowLine.Tip>{(tip) => <u>{`${tip.date()} ${tip.dragged()?.name ?? tip.items().length}`}</u>}</CashflowLine.Tip>
        </CashflowLine.Field>
        <Safe />
        <CashflowLine.Headline>{(state) => <em id="own">{state.plan().outOn ?? "fine"}</em>}</CashflowLine.Headline>
      </CashflowLine>
    ));
    const root = q("[data-cashflow-line]");
    expect([root.style.color, root.style.getPropertyValue("--cashflow-line-lane")]).toEqual(["red", "274"]);
    expect(text("#safe")).toBe("2026-12-23 2026-12-15");
    const field = q("[data-cashflow-field]");
    pointer(bill("rent"), "pointerdown", field, 50, 270, down);
    pointer(window, "pointerup", field, 50, 270, down);
    bill("rent").click();
    key(bill("pay"), "Enter");
    expect(pressed).toEqual(["rent", "pay"]);
    pointer(bill("rent"), "pointerdown", field, 50, 270, down);
    pointer(window, "pointermove", field, 53, 270, down);
    pointer(window, "pointermove", field, 63, 270, down);
    await flush();
    expect(text('[data-cashflow-item="rent"] b')).toBe("December 18 held");
    expect(text("[data-cashflow-tip]")).toBe("2026-12-18 Rent");
    expect(text("#safe")).toBe("2026-12-23 2026-12-18");
    expect(plans.length).toBeGreaterThan(0);
    pointer(window, "pointerup", field, 63, 270, down);
    // The browser sends a click after it.
    bill("rent").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
    await flush();
    expect(text('[data-cashflow-item="rent"] b')).toBe("December 18");
    expect(pressed).toEqual(["rent", "pay"]);
    key(bill("gifts"), "End");
    await flush();
    expect(text("#own")).toBe("fine");
    expect(q("[data-cashflow-line]").hasAttribute("data-out")).toBe(false);
  });

  it("takes another bill, another month and its own words for days and money", async () => {
    const items = signal(BILLS);
    const start = signal("2026-12-01");
    await show(() => (
      <CashflowLine
        {...MONTH}
        formatAmount={(amount) => `${amount / 100} zł`}
        formatDate={(date, size) => (size === "short" ? date.slice(8) : date)}
        items={items()}
        start={start()}
        today={start().replace("-01", "-12").replace("2027-12-01", "2027-01-12")}
      />
    ));
    expect(text("[data-slot=cashflow-line-headline]")).toContain("2026-12-23");
    expect(bill("rent").getAttribute("aria-label")).toBe("Rent, -950 zł");
    key(bill("rent"), "ArrowRight");
    items.set([...BILLS, { id: "gym", name: "Gym", amount: -200000, date: "2026-12-21" }]);
    await flush();
    await vi.waitFor(() => expect(bill("gym").getAttribute("aria-valuenow")).toBeTruthy());
    expect(middle("gym")).toBeCloseTo((q("[data-cashflow-field]").clientWidth * 20) / 30, 0);
    await vi.waitFor(() => expect(text("[data-slot=cashflow-line-headline]")).toContain("2026-12-21"));
    const box = q("[data-cashflow-field]");
    pointer(bill("gym"), "pointerdown", box, 66, 270, down);
    pointer(window, "pointermove", box, 63, 270, down);
    pointer(window, "pointermove", box, 53, 270, down);
    expect(bill("gym").getAttribute("aria-valuetext")).toContain("2026-12-18");
    pointer(window, "pointerup", box, 53, 270, down);
    items.set([{ id: "jan", name: "Tax", amount: -1000, date: "2027-01-20" }]);
    start.set("2027-01-01");
    await flush();
    await vi.waitFor(() => expect(text("[data-slot=cashflow-line-headline]")).toContain("2027-01-31"));
    expect(document.querySelectorAll("[data-cashflow-item]").length).toBe(1);
    expect(q(".cashflow-line__tick").textContent).toBe("05");
  });

  it("draws the same picture before and after the behaviour takes over", async () => {
    await show(() => <CashflowLine {...MONTH} items={BILLS} />);
    const picture = () => ({
      paths: [...document.querySelectorAll("[data-cashflow-line-path], [data-cashflow-area]")].map((path) => path.getAttribute("d")),
      halves: [...document.querySelectorAll("[data-cashflow-above], [data-cashflow-below]")].map((half) =>
        ["y", "height", "viewBox"].map((name) => half.getAttribute(name)),
      ),
      boxes: [...document.querySelectorAll("[data-cashflow-item], [data-cashflow-stem], [data-cashflow-zero], [data-cashflow-today]")].map((part) => {
        const { x, y, width, height } = part.getBoundingClientRect();
        return [x, y, width, height].map((n) => Math.round(n * 5) / 5);
      }),
      values: BILLS.map(({ id }) =>
        ["aria-valuemin", "aria-valuemax", "aria-valuenow", "aria-valuetext", "aria-label"].map((name) => bill(id).getAttribute(name)),
      ),
      words: q("[data-cashflow-line]").textContent,
    });
    const first = picture();
    // A key that does nothing wakes the behaviour.
    key(bill("rent"), "x");
    await flush();
    await new Promise(requestAnimationFrame);
    expect(q("[data-scrub-input]").getAttribute("aria-valuetext")).toBeTruthy();
    expect(picture()).toEqual(first);
  });

  it("works without a field, and with a disabled bill nobody can press", async () => {
    const balance = signal(135000);
    const pressed = vi.fn();
    await show(() => (
      <>
        <CashflowLine {...MONTH} balance={balance()} id="words" items={BILLS}>
          <CashflowLine.Headline />
        </CashflowLine>
        <CashflowLine {...MONTH} id="off" isDisabled items={BILLS}>
          <CashflowLine.Field>
            <CashflowLine.Items>{(item) => <CashflowLine.Item item={item()} onPress={pressed} />}</CashflowLine.Items>
          </CashflowLine.Field>
        </CashflowLine>
      </>
    ));
    expect(text("#words")).toContain("run out");
    balance.set(900000);
    await vi.waitFor(() => expect(text("#words")).toContain("make it"));
    bill("rent").click();
    key(bill("rent"), "Enter");
    expect(pressed).not.toHaveBeenCalled();
  });
});

describe("CandleChart", () => {
  const START = Date.UTC(2026, 11, 24, 9);
  const data = Array.from({ length: 300 }, (_, i) => {
    const [open, close] = [100 + Math.sin(i / 9) * 3, 100 + Math.sin((i + 1) / 9) * 3];
    return { time: START + i * 6e4, open, close, high: Math.max(open, close) + 0.2, low: Math.min(open, close) - 0.2 };
  });

  it("draws marks, buttons and words of an app, which follow the chart", async () => {
    const alarm = signal(100);
    const pressed = vi.fn();
    const Tools = () => {
      const { zoom, now, reading, isAway, price } = useCandleChart();
      return (
        <p>
          <button id="closer" onClick={() => zoom(1.5)} />
          <button id="now" onClick={now} />
          <i id="state">{`${isAway()} ${reading()?.time ?? ""} ${price().toFixed(1)}`}</i>
        </p>
      );
    };
    const hasPlot = signal(true);
    await show(() => (
      <CandleChart data={data} height={300} label="Coffee">
        <Tools />
        <CandleChart.Note>{(state) => <b id="note">{state.candle() ? "reading" : "resting"}</b>}</CandleChart.Note>
        <CandleChart.Body>
          {hasPlot() && (
            <CandleChart.Plot>
              <CandleChart.Mark id="alarm" price={alarm()}>
                <button id="raise" onClick={pressed}>
                  {alarm()}
                </button>
              </CandleChart.Mark>
            </CandleChart.Plot>
          )}
        </CandleChart.Body>
      </CandleChart>
    ));
    await vi.waitFor(() => expect(q("[data-candle-chart]").hasAttribute("data-drawn")).toBe(true));
    const plot = q("[data-candle-plot]");
    const top = () => q("#alarm").getBoundingClientRect().top - plot.getBoundingClientRect().top;
    await vi.waitFor(() => expect(q("#alarm").style.transform).toContain("translate"));
    const before = top();
    alarm.set(101);
    await vi.waitFor(() => expect(top()).toBeLessThan(before - 5));
    q("#raise").click();
    expect(pressed).toHaveBeenCalledOnce();
    expect(text("#note")).toBe("resting");
    pointer(plot, "pointermove", plot, 40, 100);
    await vi.waitFor(() => expect(text("#note")).toBe("reading"));
    expect(text("#state")).toMatch(/^false \d+ /);
    pointer(plot, "pointerdown", plot, 20, 100, { buttons: 1, pointerType: "touch" });
    pointer(window, "pointermove", plot, 24, 100, { buttons: 1, pointerType: "touch" });
    pointer(window, "pointermove", plot, 60, 100, { buttons: 1, pointerType: "touch" });
    await new Promise((resolve) => setTimeout(resolve, 120));
    pointer(window, "pointerup", plot, 60, 100, { pointerType: "touch" });
    await vi.waitFor(() => expect(text("#state")).toMatch(/^true/));
    q("#now").click();
    await vi.waitFor(() => expect(text("#state")).toMatch(/^false/));
    // Another plot: it is drawn again.
    hasPlot.set(false);
    await flush();
    hasPlot.set(true);
    await flush();
    await vi.waitFor(() => expect(q("#alarm").style.transform).toContain("translate"));
    await vi.waitFor(() => {
      const canvas = q<HTMLCanvasElement>("canvas");
      expect(
        canvas
          .getContext("2d")!
          .getImageData(0, 0, canvas.width, canvas.height)
          .data.some((value) => value > 0),
      ).toBe(true);
    });
  });
});
