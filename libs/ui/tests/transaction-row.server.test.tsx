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
