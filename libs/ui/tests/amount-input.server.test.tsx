// Server suite: `AmountInput` at rest.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { AmountInput } from "../src/components/amount-input/index.ts";

const plain = (html: string) => html.replace(/<!--.*?-->/g, "");

test("amount input SSR: number, field, balance and a button that can be pressed", async () => {
  const html = plain(
    await renderToString(() => <AmountInput class="mine" currency="EUR" balance={124050} defaultValue={2550} name="amount" onSend={() => {}} />),
  );
  const field = html.match(/<input[^>]*>/)?.[0] ?? "";
  for (const part of ['value="25.50"', 'name="amount"', 'inputmode="none"', 'aria-label="Amount"', 'aria-invalid="false"'])
    assert.ok(field.includes(part), `${part} in ${field}`);
  assert.match(html, /class="amount-input mine"/);
  assert.match(html, /data-amount-text[^>]*>€25\.50</);
  assert.match(html, /Balance <span[^>]*>€1,240\.50</);
  assert.equal(html.match(/data-amount-key=/g)?.length, 12);
  assert.doesNotMatch(html.match(/<button[^>]*data-amount-send[^>]*>/)![0], /disabled/);
  assert.match(html, /Send €25\.50/);
  assert.match(html.match(/<button[^>]*data-amount-done[^>]*>/)![0], /hidden/);
  const described = field.match(/aria-describedby="([^"]+)"/)![1];
  assert.match(html, new RegExp(`data-amount-note[^>]*id="${described}"|id="${described}"[^>]*data-amount-note`));
});

test("amount input SSR: nothing typed, too much, no button, no keypad, no decimals", async () => {
  const empty = plain(await renderToString(() => <AmountInput onSend={() => {}} />));
  assert.match(empty, /data-empty/);
  assert.match(empty, /data-amount-text[^>]*>\$0</);
  assert.match(empty.match(/<button[^>]*data-amount-send[^>]*>/)![0], /disabled/);
  const over = plain(
    await renderToString(() => (
      <AmountInput currency="EUR" locale="de-DE" balance={1000} defaultValue={1550} onSend={() => {}} labels={{ over: (more) => `${more} fehlen` }} />
    )),
  );
  assert.match(over, /data-over/);
  assert.match(over, /aria-invalid="true"/);
  assert.match(over, /5,50\s€ fehlen/);
  assert.match(over, /value="15,50"/);
  const bare = plain(await renderToString(() => <AmountInput currency="JPY" showKeypad={false} defaultValue={1200} />));
  assert.match(bare, /¥1,200/);
  assert.match(bare, /inputmode="decimal"/);
  assert.doesNotMatch(bare, /data-amount-key|data-amount-send|data-amount-result/);
  const yen = plain(await renderToString(() => <AmountInput currency="JPY" />));
  assert.match(yen.match(/<button[^>]*data-amount-key="\."[^>]*>/)![0], /disabled/);
});
