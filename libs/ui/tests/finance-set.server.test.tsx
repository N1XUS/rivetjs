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
  assert.deepEqual(all(html, /aria-pressed="true"[^>]*data-slot="money-pots-size"[^>]*>([^<]+)</g), ["€50"]);
  assert.match(html, /Drag a drop, or press two pots/);
  assert.doesNotMatch(plain(await renderToString(() => <MoneyPots amounts={[1000]} pots={pots} />)), /money-pots-drops/);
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
