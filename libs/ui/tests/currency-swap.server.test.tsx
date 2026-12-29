// Server suite: `CurrencySwap` at rest.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { CurrencySwap } from "../src/components/currency-swap/index.ts";

const plain = (html: string) => html.replace(/<!--.*?-->/g, "");
const EURO: Record<string, number> = { EUR: 1, USD: 1.086, JPY: 163.4 };
const rate = (from: string, to: string) => EURO[to]! / EURO[from]!;

test("currency swap SSR: both sides, the rate, the line, the countdown and the currencies", async () => {
  const html = plain(
    await renderToString(() => (
      <CurrencySwap
        class="mine"
        defaultValue={{ from: "EUR", to: "USD", amount: 25000 }}
        currencies={["EUR", "USD"]}
        rate={rate}
        trend={() => [1, 2, 3]}
        holdFor={20}
      />
    )),
  );
  assert.match(html, /class="currency-swap mine"/);
  const fields = [...html.matchAll(/<input[^>]*>/g)].map(([field]) => field);
  assert.match(fields[0]!, /aria-label="You pay, Euro"/);
  assert.match(fields[0]!, /value="250"/);
  assert.match(fields[1]!, /aria-label="You get, US Dollar"/);
  assert.match(fields[1]!, /value="271\.50"/);
  assert.match(html, /data-currency-text[^>]*>250\.00</);
  assert.match(html, /data-currency-text[^>]*>271\.50</);
  assert.match(html, /data-currency-rate[^>]*>1\.0860</);
  assert.match(html, /<path d="M4 36L48 20L92 4"/);
  assert.match(html, /Held for 20 seconds/);
  assert.match(html.match(/<button[^>]*data-currency-pick="USD"[^>]*>/)![0], /aria-pressed="true"/);
  assert.match(html.match(/<button[^>]*data-currency-pick="EUR"[^>]*>/)![0], /aria-pressed="false"/);
});

test("currency swap SSR: another language, no decimals, disabled, nothing extra", async () => {
  const html = plain(
    await renderToString(() => (
      <CurrencySwap
        locale="de-DE"
        value={{ from: "EUR", to: "JPY", amount: 123450 }}
        rate={rate}
        isDisabled
        labels={{ pay: "Du zahlst", get: "Du bekommst" }}
      />
    )),
  );
  assert.match(html, /aria-label="Du zahlst, Euro"/);
  assert.match(html, /aria-label="Du bekommst, Japanischer Yen"/);
  assert.match(html, /1\.234,50/);
  assert.match(html, /201\.717</);
  assert.match(html, /163,4000/);
  assert.equal(html.match(/<(input|button)[^>]*disabled/g)?.length, 3);
  assert.doesNotMatch(html, /data-currency-pick=|data-currency-line|currency-swap-hold/);
});

test("currency swap SSR: parts in another order, own content in a side", async () => {
  const html = plain(
    await renderToString(() => (
      <CurrencySwap defaultValue={{ from: "EUR", to: "USD", amount: 25000 }} currencies={["EUR", "USD"]} rate={rate}>
        <CurrencySwap.Picks>
          <CurrencySwap.Pick currency="USD">Dollar</CurrencySwap.Pick>
        </CurrencySwap.Picks>
        <CurrencySwap.Sides class="mine">
          <CurrencySwap.Side role="pay">{(side) => <p>{`${side.role()} ${side.currency()} ${side.amount()} ${side.text()}`}</p>}</CurrencySwap.Side>
          <CurrencySwap.Side role="get" />
        </CurrencySwap.Sides>
        <CurrencySwap.Rate>
          <CurrencySwap.Quote>{(state) => <b>{state.text()}</b>}</CurrencySwap.Quote>
        </CurrencySwap.Rate>
      </CurrencySwap>
    )),
  );
  assert.ok(html.indexOf(">Dollar<") < html.indexOf('data-currency-side="EUR"'));
  assert.match(html, /aria-pressed="true"[^>]*>Dollar</);
  assert.match(html, /<p>pay EUR 25000 250\.00<\/p>/);
  assert.match(html, /<b>1 EUR = 1\.0860 USD<\/b>/);
  assert.equal(html.match(/<input/g)?.length, 1);
  await assert.rejects(
    renderToString(() => <CurrencySwap.Coin />),
    /CurrencySwap\.Coin outside CurrencySwap/,
  );
});
