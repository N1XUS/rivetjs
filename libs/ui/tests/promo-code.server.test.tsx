// Server suite: `PromoCode` at rest, in each state it can be rendered in.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { PromoCode } from "../src/components/promo-code/index.ts";
import type { PromoAnswer } from "../src/components/promo-code/index.ts";

const plain = (html: string) => html.replace(/<!--.*?-->/g, "");
const tag = (html: string, attribute: string) => html.match(new RegExp(`<[a-z]+[^>]*${attribute}[^>]*>`))?.[0] ?? "";
const bill = (answer: PromoAnswer | null, code = "") =>
  renderToString(() => (
    <PromoCode class="mine" onApply={() => null} currency="EUR" locale="en-US" name="promo" defaultCode={code} defaultAnswer={answer}>
      <PromoCode.Field />
      <PromoCode.Summary>
        <PromoCode.Line amount={9000}>Subtotal</PromoCode.Line>
        <PromoCode.Discount />
        <PromoCode.Line amount={0} zeroLabel="Free">
          Delivery
        </PromoCode.Line>
        <PromoCode.Line amount={9000} isTotal>
          Total
        </PromoCode.Line>
      </PromoCode.Summary>
    </PromoCode>
  )).then(plain);

test("promo code SSR: closed, a field that can be tapped at once", async () => {
  const html = await bill(null);
  assert.match(html, /class="promo-code mine"/);
  assert.match(html, /data-state="idle"/);
  const field = tag(html, "data-promo-input");
  for (const part of ['name="promo"', 'aria-label="Add a promo code"', 'enterkeyhint="go"', 'autocomplete="off"', 'maxlength="24"'])
    assert.ok(field.includes(part), `${part} in ${field}`);
  assert.doesNotMatch(field, /readonly|disabled|hidden|aria-invalid/i);
  assert.match(tag(html, "data-promo-apply"), /inert/);
  assert.match(tag(html, "data-promo-remove"), /inert/);
  assert.match(tag(html, "data-promo-discount"), /hidden/);
  assert.match(html, /€90\.00/);
  assert.match(html, />Free</);
});

test("promo code SSR: accepted, with the code, the row and the way back", async () => {
  const html = await bill({ status: "accepted", amount: 900, label: "Spring sale" }, "SPRING");
  assert.match(html, /data-state="accepted"/);
  const field = tag(html, "data-promo-input");
  assert.match(field, /value="SPRING"/);
  assert.match(field, /name="promo"/);
  assert.match(field, /hidden/);
  assert.match(html, /data-promo-text[^>]*>(<!--[^>]*-->)?SPRING</);
  assert.match(tag(html, "data-promo-apply"), /inert/);
  assert.doesNotMatch(tag(html, "data-promo-remove"), /inert/);
  assert.doesNotMatch(tag(html, "data-promo-discount"), /hidden/);
  assert.match(html, /Spring sale/);
  assert.match(html, /[-−]€9\.00/);
});

test("promo code SSR: refused and waiting are read with the field", async () => {
  const refused = await bill({ status: "refused", reason: "This code has ended." }, "OLD");
  assert.match(refused, /data-state="editing"/);
  assert.match(refused, /data-note="refused"/);
  assert.match(tag(refused, "data-promo-input"), /aria-invalid="true"/);
  const id = tag(refused, "data-promo-input").match(/aria-describedby="([^"]+)"/)![1];
  assert.ok(tag(refused, "data-promo-note").includes(`id="${id}"`));
  assert.match(refused, /This code has ended\./);
  const waiting = await bill({ status: "waiting", reason: "Add €10 more." }, "MORE");
  assert.match(waiting, /data-note="waiting"/);
  assert.doesNotMatch(tag(waiting, "data-promo-input"), /aria-invalid/);
});

test("promo code SSR: the field alone, disabled", async () => {
  const html = plain(await renderToString(() => <PromoCode onApply={() => null} isDisabled />));
  assert.match(tag(html, "data-promo-input"), /disabled/);
  assert.match(html, /data-disabled="true"/);
  assert.doesNotMatch(html, /promo-code__summary/);
});

test("promo code SSR: a note of the app before the field still describes it, parts stand alone", async () => {
  const html = plain(
    await renderToString(() => (
      <PromoCode onApply={() => null} defaultCode="OLD" defaultAnswer={{ status: "refused", reason: "This code has ended." }}>
        <PromoCode.Note>
          {(note) => (
            <>
              {note.reason()} <a href="/terms">{note.kind()}</a>
            </>
          )}
        </PromoCode.Note>
        <PromoCode.Offer code="SPRING10" />
        <PromoCode.Field>
          <PromoCode.Pill>
            <PromoCode.Input id="mine" data-slot="own" />
          </PromoCode.Pill>
        </PromoCode.Field>
      </PromoCode>
    )),
  );
  const field = tag(html, "data-promo-input");
  const id = field.match(/aria-describedby="([^"]+)"/)![1];
  assert.match(html, new RegExp(`<p[^>]*id="${id}"[^>]*>This code has ended\\. <a href="/terms">refused</a></p>`));
  assert.doesNotMatch(html, /data-promo-note/);
  assert.match(field, /data-slot="own"/);
  assert.doesNotMatch(field, /aria-label/);
  assert.match(html, />Use SPRING10</);
  assert.doesNotMatch(html, /data-promo-apply/);
});

test("promo code SSR: without a field", async () => {
  const html = plain(
    await renderToString(() => (
      <PromoCode onApply={() => null} defaultCode="TEN" defaultAnswer={{ status: "accepted", amount: 1000 }} locale="en-US">
        <PromoCode.Discount>{(discount) => <dt>{`${discount.name()}: ${discount.off()}`}</dt>}</PromoCode.Discount>
      </PromoCode>
    )),
  );
  assert.match(html, /<dt>TEN: -\$10\.00<\/dt>/);
});
