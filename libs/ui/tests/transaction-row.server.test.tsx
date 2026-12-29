// Server suite: `TransactionRow` at rest.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { TransactionRow } from "../src/components/transaction-row/index.ts";

const plain = (html: string) => html.replace(/<!--.*?-->/g, "");

test("transaction row SSR: closed, the receipt is in the page, the button knows about it", async () => {
  const html = plain(
    await renderToString(() => (
      <TransactionRow.List class="mine">
        <TransactionRow amount={-1265} currency="EUR" description="Today, 09:12" title="Green Corner">
          <TransactionRow.Detail label="Bread, eggs">€6.85</TransactionRow.Detail>
        </TransactionRow>
        <TransactionRow amount={210000} currency="EUR" isNew status="pending" title="Studio Nord" />
      </TransactionRow.List>
    )),
  );
  assert.match(html, /<ul[^>]*class="transaction-row__list mine"/);
  const [first, second] = html.split("<li").slice(1) as [string, string];
  assert.doesNotMatch(first.split(">")[0]!, /data-open|data-status|data-watched/);
  assert.match(first, /aria-expanded="false"/);
  // The behaviour names the relation: an id made here would keep the whole press code on every page with a button.
  assert.doesNotMatch(first, /aria-controls/);
  assert.match(first, />-€12\.65</);
  assert.match(first, /Bread, eggs/);
  // Nothing to open: no button. New, but rendered by the server: it is simply there.
  assert.doesNotMatch(second, /<button|data-arriving/);
  assert.match(second, />\+€2,100\.00</);
  assert.match(second, />Paying</);
  assert.match(second, /role="status"[^>]*><\/span>/);
});

test("transaction row SSR: open, a long amount grows less", async () => {
  const html = plain(
    await renderToString(() => (
      <TransactionRow amount={-123456789} defaultOpen status="failed" title="Harbour Boats">
        <TransactionRow.Actions>Later</TransactionRow.Actions>
      </TransactionRow>
    )),
  );
  assert.match(html, /<li[^>]*data-open=""/);
  assert.match(html, /aria-expanded="true"/);
  assert.match(html, /--transaction-row-scale:\s*1\.21/);
  assert.match(html, />Declined</);
});

test("transaction row SSR: a title that begins with an emoji keeps it whole", async () => {
  const html = (await renderToString(() => <TransactionRow amount={-450} currency="EUR" title="🦊 Fox Coffee" />)).replace(/<!--.*?-->/g, "");
  assert.match(html, />🦊<\/span>/);
});

test("transaction row SSR: a link instead of a receipt; words, style and attributes of the app stay", async () => {
  const html = plain(
    await renderToString(() => (
      <TransactionRow
        amount={-450}
        currency="EUR"
        formatAmount={(amount) => `${amount / 100} euros`}
        href="/payments/7"
        id="fox"
        style={{ color: "red" }}
        title="Fox Coffee"
      />
    )),
  );
  assert.match(html, /<a[^>]*href="\/payments\/7"/);
  assert.doesNotMatch(html, /aria-expanded|data-transaction-head|data-transaction-more|<button/);
  assert.match(html, />-4\.5 euros</);
  assert.match(html, /<li[^>]*id="fox"/);
  assert.match(html, /style="--transaction-row-scale:\s*1\.7;\s*color:\s*red/);
});

test("transaction row SSR: the app draws the whole row, piece by piece", async () => {
  const html = plain(
    await renderToString(() => (
      <TransactionRow amount={-450} title="Fox Coffee" description="Today" status="settled">
        {({ title, amount, status }) => (
          <>
            <TransactionRow.Head class="mine">
              <TransactionRow.Thumb>
                {({ status: now }) => (
                  <>
                    <TransactionRow.Picture>
                      <i>{now()}</i>
                    </TransactionRow.Picture>
                    <TransactionRow.Badge status="settled">ok</TransactionRow.Badge>
                  </>
                )}
              </TransactionRow.Thumb>
              <TransactionRow.Name>
                <TransactionRow.Title>{title().toUpperCase()}</TransactionRow.Title>
                <TransactionRow.Description>Card 42</TransactionRow.Description>
              </TransactionRow.Name>
              <TransactionRow.Amount>
                <b>{amount()}</b>
                <small>EUR 4.10</small>
              </TransactionRow.Amount>
            </TransactionRow.Head>
            <TransactionRow.Receipt aria-label="All about it">{status()}</TransactionRow.Receipt>
          </>
        )}
      </TransactionRow>
    )),
  );
  assert.match(html, /<button[^>]*aria-expanded="false"[^>]*class="transaction-row__head mine"/);
  assert.match(html, /<i>settled<\/i>/);
  assert.match(html, /data-badge="settled">ok</);
  assert.doesNotMatch(html, /data-badge="failed"|transaction-row__ring/);
  assert.match(html, />FOX COFFEE</);
  assert.match(html, />Card 42</);
  assert.match(html, /data-transaction-amount=""><b>-\$4\.50<\/b><small>EUR 4\.10<\/small>/);
  assert.match(html, /aria-label="All about it"[^>]*>settled</);
});
