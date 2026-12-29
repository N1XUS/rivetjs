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

test("payment card SSR: other groups, a longer code, parts of the app", async () => {
  const html = plain(
    await renderToString(() => (
      <PaymentCard {...card} groups={[4, 6, 5]} codeLength={4} labels={{ unfrozen: "Aktiv" }} style={{ "--payment-card-width": "300px" }}>
        <PaymentCard.Card aria-label="Mine" />
        <PaymentCard.Note>
          <a href="tel:1">Call us</a>
        </PaymentCard.Note>
      </PaymentCard>
    )),
  );
  assert.match(html, /•••• •••••• •2841/);
  assert.match(html, /data-card-code[^>]*>••••</);
  assert.match(html, /role="group" aria-label="Mine"|aria-label="Mine"[^>]*role="group"/);
  assert.match(html, /payment-card-note[^>]*><a href="tel:1">Call us<\/a><\/p>/);
  assert.match(html, /--payment-card-width:300px/);
  assert.doesNotMatch(html, /payment-card-actions|data-card-line/);
});

test("payment card SSR: a detail that cannot be copied", async () => {
  const html = plain(
    await renderToString(() => (
      <PaymentCard {...card}>
        <PaymentCard.Card>
          <PaymentCard.Back>
            <PaymentCard.Detail disabled field="holder" />
            <PaymentCard.Detail field="expiry" />
          </PaymentCard.Back>
        </PaymentCard.Card>
      </PaymentCard>
    )),
  );
  assert.match(html.match(/<button[^>]*data-card-detail="holder"[^>]*>/)![0], / disabled/);
  assert.doesNotMatch(html.match(/<button[^>]*data-card-detail="expiry"[^>]*>/)![0], / disabled/);
});
