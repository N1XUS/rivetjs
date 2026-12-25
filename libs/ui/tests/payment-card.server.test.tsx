// Server suite: `PaymentCard` at rest. What the bank alone knows is never in the page.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { PaymentCard } from "../src/components/payment-card/index.ts";

const plain = (html: string) => html.replace(/<!--.*?-->/g, "");
const card = { label: "Everyday", last4: "2841", expiry: "09/29", holder: "Mia Laurent" };

test("payment card SSR: both faces, no number and no code", async () => {
  let asked = 0;
  const html = plain(
    await renderToString(() => (
      <PaymentCard
        {...card}
        art="/tide.jpg"
        class="mine"
        note="€2,000 a month"
        onFreezeChange={() => {}}
        onReveal={() => {
          asked++;
          return { number: "4000001234562841", code: "318" };
        }}
      />
    )),
  );
  assert.equal(asked, 0);
  assert.match(html, /class="payment-card mine"/);
  assert.match(html, /•••• •••• •••• 2841/);
  assert.doesNotMatch(html, /4000|318/);
  assert.match(html, /€2,000 a month/);
  assert.match(html, />Details</);
  assert.match(html, />Freeze</);
  assert.equal(html.match(/<img[^>]*src="\/tide\.jpg"/g)?.length, 2);
  assert.match(html.match(/<button[^>]*data-card-detail="number"[^>]*>/)![0], /disabled/);
  assert.match(html.match(/<button[^>]*data-card-detail="holder"[^>]*>/)![0], /aria-label="Copy name, Mia Laurent"/);
});

test("payment card SSR: frozen, other words, nothing to freeze", async () => {
  const frozen = plain(await renderToString(() => <PaymentCard {...card} isFrozen labels={{ unfreeze: "Auftauen", frozen: "Gesperrt" }} />));
  assert.match(frozen, /data-frozen="true"/);
  assert.match(frozen, />Auftauen</);
  assert.match(frozen, />Gesperrt</);
  assert.doesNotMatch(frozen, /<canvas/);
  const simple = plain(await renderToString(() => <PaymentCard {...card} />));
  assert.doesNotMatch(simple, /payment-card-freeze/);
});
