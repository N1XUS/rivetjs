// Server suite: the live and movable half of the finance set as it stands before any script: MoneyPots, CashflowLine, CandleChart,
// PriceTicker, OrderBook.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { CandleChart } from "../src/components/candle-chart/index.ts";
import { CashflowLine } from "../src/components/cashflow-line/index.ts";
import { MoneyPots } from "../src/components/money-pots/index.ts";
import { OrderBook } from "../src/components/order-book/index.ts";
import { PriceTicker } from "../src/components/price-ticker/index.ts";

const plain = (html: string) => html.replace(/<!--.*?-->/g, "");
const all = (html: string, pattern: RegExp) => [...html.matchAll(pattern)].map(([, found]) => found);

test("money pots SSR: buttons with their level, a full one is done, the middle drop is chosen", async () => {
  const pots = [
    { id: "trip", name: "Lisbon", amount: 45000, goal: 90000 },
    { id: "bike", name: "Bike", amount: 60000, goal: 60000, color: "teal" },
  ];
  const html = plain(await renderToString(() => <MoneyPots class="mine" currency="EUR" pots={pots} />));
  assert.match(html, /class="money-pots mine"/);
  assert.match(html, /aria-label="Lisbon, €450 of €900"/);
  assert.match(html, /style="height:\s*48\.00%/);
  assert.match(html, /style="color:\s*teal/);
  assert.equal(all(html, /data-(done)=/g).length, 1);
  assert.deepEqual(all(html, /data-slot="money-pots-size"[^>]*aria-pressed="true"[^>]*>([^<]+)</g), ["€50"]);
  assert.match(html, /Drag a drop, or press two pots/);
  assert.doesNotMatch(plain(await renderToString(() => <MoneyPots amounts={[1000]} pots={pots} />)), /money-pots-drops/);
});

test("money pots SSR: pots alone, one of them drawn by the app; what the root is told reaches its parts", async () => {
  const pots = [
    { id: "trip", name: "Lisbon", amount: 45000, goal: 90000 },
    { id: "bike", name: "Bike", amount: 1000 },
  ];
  const html = plain(
    await renderToString(() => (
      <MoneyPots currency="EUR" formatAmount={(amount) => `${amount / 100} euros`} isDisabled pots={pots} role="region" style={{ width: "20rem" }}>
        <MoneyPots.Pots aria-label="Goals">
          {(pot) => (
            <MoneyPots.Pot pot={pot()} class="mine">
              {(state) => (
                <>
                  <MoneyPots.Tank style={{ height: "4rem" }}>{state.name()[0]}</MoneyPots.Tank>
                  <MoneyPots.PotName icon={<i>!</i>} />
                  <b>{`${state.amount()} ${state.goal() ?? "no goal"} ${state.share().toFixed(2)}`}</b>
                </>
              )}
            </MoneyPots.Pot>
          )}
        </MoneyPots.Pots>
      </MoneyPots>
    )),
  );
  assert.deepEqual(all(html, /<b>([^<]+)</g), ["450 euros 900 euros 0.50", "10 euros no goal 0.02"]);
  assert.equal(all(html, /money-pots__check"><(i)>/g).length, 2);
  assert.deepEqual(all(html, /money-pots__inside">([^<]+)</g), ["L", "B"]);
  assert.match(html, /role="region"/);
  assert.match(html, /aria-label="Goals"/);
  assert.match(html, /style="color:\s*var\(--chart-1\);\s*height:\s*4rem/);
  assert.equal(all(html, /class="money-pots__pot (mine)"/g).length, 2);
  assert.equal(all(html, /<button[^>]* (disabled)/g).length, 2);
  assert.doesNotMatch(html, /money-pots-hint|money-pots-drops|data-pot-amount/);
});

test("cashflow line SSR: the whole month, what is paid only counts, pay cannot be moved", async () => {
  const items = [
    { id: "food", name: "Food", amount: -12000, date: "2026-12-05" },
    { id: "rent", name: "Rent", amount: -95000, date: "2026-12-15" },
    { id: "pay", name: "Salary", amount: 210000, date: "2026-12-27", isFixed: true },
  ];
  const render = async (balance: number) =>
    plain(await renderToString(() => <CashflowLine balance={balance} currency="EUR" daily={1300} items={items} start="2026-12-01" today="2026-12-12" />));
  const html = await render(150000);
  assert.match(html, /You make it to December 31/);
  assert.match(html, /Lowest on December 26: €92\.00/);
  assert.deepEqual(all(html, /data-cashflow-item="(\w+)"/g), ["rent", "pay"]);
  assert.match(html, /aria-label="Rent, -€950\.00"[^>]*aria-valuetext="December 15"[^>]*|aria-valuetext="December 15"[^>]*aria-label="Rent, -€950\.00"/);
  assert.equal(all(html, /role="(slider)"/g).length, 1);
  assert.match(html, /aria-label="Salary, €2,100\.00, December 27"/);
  assert.match(html, /<path[^>]*d="M0 [\d.]+C/);
  const short = await render(100000);
  assert.match(short, /You run out on December 15/);
  assert.match(short, /data-out="true"/);
});

test("cashflow line SSR: the field alone, bills of an app, words of an app", async () => {
  const items = [
    { id: "rent", name: "Rent", amount: -95000, date: "2026-12-15" },
    { id: "pay", name: "Salary", amount: 210000, date: "2026-12-27", isFixed: true },
  ];
  const html = plain(
    await renderToString(() => (
      <CashflowLine balance={150000} formatDate={(date) => date} items={items} start="2026-12-01" style={{ color: "red" }} today="2026-12-12">
        <CashflowLine.Field>
          <CashflowLine.Items>
            {(item) => (
              <CashflowLine.Item item={item()} onPress={() => {}}>
                {(state) => <b>{state.day()}</b>}
              </CashflowLine.Item>
            )}
          </CashflowLine.Items>
        </CashflowLine.Field>
        <CashflowLine.Lowest>{(state) => state.plan().lowest.date}</CashflowLine.Lowest>
      </CashflowLine>
    )),
  );
  assert.doesNotMatch(html, /cashflow-line__(headline|tick|tip|coin)/);
  assert.deepEqual(all(html, /<b>([\d-]+)<\/b>/g), ["2026-12-15", "2026-12-27"]);
  assert.deepEqual(all(html, /role="(slider|button|img)"/g), ["slider", "button"]);
  assert.match(html, /class="cashflow-line__lowest"[^>]*>2026-12-15</);
  assert.match(html, /style="--cashflow-line-lane:[^"]*color:\s*red/);
});

const candles = Array.from({ length: 200 }, (_, i) => {
  const open = 100 + Math.sin(i / 9) * 3;
  const close = 100 + Math.sin((i + 1) / 9) * 3;
  return { time: Date.UTC(2026, 11, 24, 9) + i * 6e4, open, close, high: Math.max(open, close) + 0.2, low: Math.min(open, close) - 0.2, volume: 10 };
});

test("candle chart SSR: a picture of the newest candles, or a table of them", async () => {
  const html = plain(await renderToString(() => <CandleChart currency="EUR" data={candles} label="Coffee" />));
  assert.match(html, /data-candle-price[^>]*>€9\d\.\d\d</);
  assert.match(html, /<path class="candle-chart__up" d="M-/);
  assert.ok(all(html, /class="candle-chart__hour"[^>]*>(\d\d:\d\d)</g).length > 3);
  assert.match(html, /type="range"[^>]*/);
  assert.match(html, /max="199"/);
  assert.doesNotMatch(html, /<table/);
  const last = { ...candles[199]!, time: candles[199]!.time + 6e4, close: 105 };
  const table = plain(await renderToString(() => <CandleChart data={candles} kind="table" last={last} />));
  assert.equal(all(table, /<th scope="(row)"/g).length, 40);
  assert.match(table, /<th scope="row">12:20<\/th>/);
  assert.match(table, /data-candle-price[^>]*>105\.00</);
});

test("candle chart SSR: marks at their price and minute, a table of an app, its own clock", async () => {
  const minute = (i: number) => candles[i]!.time;
  const html = plain(
    await renderToString(() => (
      <CandleChart data={candles} formatPrice={(price) => `${price.toFixed(1)} zł`} formatTime={(time) => `t${time / 6e4}`} style={{ color: "red" }}>
        <CandleChart.Body>
          <CandleChart.Plot>
            <CandleChart.Mark price={100}>paid</CandleChart.Mark>
            <CandleChart.Mark price={100} time={minute(199)}>
              last
            </CandleChart.Mark>
          </CandleChart.Plot>
        </CandleChart.Body>
      </CandleChart>
    )),
  );
  assert.doesNotMatch(html, /candle-chart__(head|back|scroll)/);
  assert.match(html, /style="top:\s*[\d.]+px;?[^"]*"[^>]*>paid/);
  // 64 px of prices, 18 px free, half a candle.
  assert.match(html, /left:\s*calc\(100% - 86\.5px\)[^>]*>last/);
  assert.match(html, /class="candle-chart__hour"[^>]*>t\d+</);
  assert.match(html, /class="candle-chart__tag"[^>]*>[\d.]+ zł/);
  assert.match(html, /--candle-chart-height:[^"]*color:\s*red/);
  const table = plain(
    await renderToString(() => (
      <CandleChart data={candles} kind="table">
        <CandleChart.Table head={<th>Volume</th>} rows={3}>
          {(candle) => <td>{candle().volume}</td>}
        </CandleChart.Table>
      </CandleChart>
    )),
  );
  assert.deepEqual(all(table, /<tr>(.*?)<\/tr>/g), ["<th>Volume</th>", "<td>10</td>", "<td>10</td>", "<td>10</td>"]);
});

test("price ticker SSR: rows in their order, change with sign and arrow", async () => {
  const items = [
    { id: "moss", name: "Moss", price: 16.03, open: 16.37, history: [16.4, 16.2] },
    { id: "fern", name: "Fern", description: "Tea", price: 48.12, open: 47.27 },
  ];
  const html = plain(await renderToString(() => <PriceTicker items={items} label="Today" sort="move" onAction={() => {}} />));
  assert.deepEqual(all(html, /data-price-row="(\w+)"/g), ["fern", "moss"]);
  assert.deepEqual(all(html, /data-price-change[^>]*>([^<]+)</g), ["+1.8%", "-2.1%"]);
  assert.deepEqual(all(html, /data-direction="(\w+)"/g), ["up", "down"]);
  assert.match(html, /<button[^>]*data-action[^>]*>Fern</);
  assert.match(html, /aria-label="Pause"[^>]*aria-pressed="false"|aria-pressed="false"[^>]*aria-label="Pause"/);
});

test("price ticker SSR: links, own rows, no head", async () => {
  const items = [
    { id: "moss", name: "Moss", price: 16.03, open: 16.37, href: "/moss" },
    { id: "fern", name: "Fern", description: "Tea", price: 48.12, open: 47.27 },
  ];
  const html = plain(
    await renderToString(() => (
      <PriceTicker currency="EUR" defaultPaused items={items} style={{ color: "red" }}>
        <PriceTicker.List>
          {(item) => (
            <PriceTicker.Row item={item()} class="mine">
              {(row) => (
                <>
                  <PriceTicker.RowName />
                  <b>{`${row.price()} ${row.change()} ${row.isDown() ? "down" : "up"}`}</b>
                  <PriceTicker.RowChange icon={({ isDown }) => <i>{isDown() ? "v" : "n"}</i>} />
                </>
              )}
            </PriceTicker.Row>
          )}
        </PriceTicker.List>
        <PriceTicker.PauseButton aria-label="Stop">{({ isPaused }) => <u>{isPaused() ? "Go on" : "Stop"}</u>}</PriceTicker.PauseButton>
      </PriceTicker>
    )),
  );
  assert.match(html, /<a[^>]*data-action=""[^>]*href="\/moss"[^>]*>Moss<|<a[^>]*href="\/moss"[^>]*data-action=""[^>]*>Moss</);
  assert.deepEqual(all(html, /<b>([^<]+)</g), ["€16.03 -2.1% down", "€48.12 +1.8% up"]);
  assert.deepEqual(all(html, /<i>(\w)</g), ["v", "n"]);
  assert.deepEqual(all(html, /style="transform:\s*translateY\((\d+%)\)/g), ["0%", "100%"]);
  assert.match(html, /aria-label="Stop"[^>]*aria-pressed="true"[^>]*><u>Go on</);
  assert.match(html, /style="color:\s*red/);
  assert.doesNotMatch(html, /price-ticker-head|data-price-line|data-price-value/);
});

test("order book SSR: a table from the worst ask to the worst bid, an order marked", async () => {
  const asks = [101.24, 101.26, 101.28].map((price, i) => ({ price, amount: 40 + i * 10 }));
  const bids = [101.2, 101.18].map((price) => ({ price, amount: 30 }));
  const html = plain(await renderToString(() => <OrderBook asks={asks} bids={bids} levels={2} />));
  assert.deepEqual(all(html, /data-book-level="([^"]+)"/g), ["ask 101.26", "ask 101.24", "bid 101.2", "bid 101.18"]);
  assert.match(html, /data-book-middle[^>]*>101\.22</);
  assert.match(html, /Gap 0\.04/);
  assert.match(html, /role="table"/);
  const ordered = plain(await renderToString(() => <OrderBook asks={asks} bids={bids} currency="EUR" order={{ side: "buy", amount: 60 }} />));
  assert.match(ordered, /Buy 60 for €6,074\.80/);
  assert.equal(all(ordered, /data-(reached)=/g).length, 2);
});

test("order book SSR: an amount far below one is not written as nothing", async () => {
  const html = plain(await renderToString(() => <OrderBook asks={[{ price: 91240, amount: 0.00042 }]} bids={[{ price: 91230, amount: 1.5 }]} levels={1} />));
  assert.deepEqual(all(html, /data-book-amount[^>]*>([^<]+)</g), ["0.00042", "1.5"]);
});

test("order book SSR: numbers, sizes and parts of an app", async () => {
  const level = { price: 100, amount: 2 };
  const html = plain(
    await renderToString(() => (
      <OrderBook
        amountDigits={3}
        asks={[level]}
        bids={[{ price: 98, amount: 1 }]}
        defaultPaused
        formatPrice={(price) => `${price} pts`}
        levels={1}
        middleHeight={60}
        rowHeight={30}
      >
        <OrderBook.Head>
          <OrderBook.Label>Fern</OrderBook.Label>
        </OrderBook.Head>
        <OrderBook.Ladder class="mine" style={{ color: "red" }}>
          <OrderBook.Levels side="ask" />
          <OrderBook.Middle />
          <OrderBook.Levels side="bid">{(row) => <OrderBook.Row row={row()}>{(state) => <i>{state.total()}</i>}</OrderBook.Row>}</OrderBook.Levels>
        </OrderBook.Ladder>
      </OrderBook>
    )),
  );
  assert.doesNotMatch(html, /order-book-pause|columnheader/);
  assert.match(html, />Fern</);
  assert.match(html, /class="order-book__ladder mine"[^>]*style="[^"]*height:\s*120px[^"]*color:\s*red/);
  assert.deepEqual(all(html, /data-book-price[^>]*>([^<]+)</g), ["100 pts"]);
  assert.deepEqual(all(html, /data-book-amount[^>]*>([^<]+)</g), ["2.000"]);
  assert.match(html, /data-book-middle[^>]*>99 pts</);
  assert.match(html, /translateY\(90px\)[^>]*><i>1\.000</);
  await assert.rejects(
    renderToString(() => <OrderBook.Middle />),
    /OrderBook\.Middle outside OrderBook/,
  );
});
