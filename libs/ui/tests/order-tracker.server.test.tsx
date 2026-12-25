// Server suite: `OrderTracker` in each state, complete from the first picture on.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { OrderTracker } from "../src/components/order-tracker/index.ts";
import { keptStyle } from "../src/utils/kept-style.ts";
import type { OrderTracker as Types } from "../src/components/order-tracker/index.ts";

const plain = (html: string) => html.replace(/<!--.*?-->/g, "");
const at = (time: string) => `2026-12-29T${time}:00+01:00`;
const steps = ["Packed", "Sent", "Nearby", "Home"].map((label) => ({ id: label.toLowerCase(), label }));
const order = (more: Partial<Types["Props"]> = {}) =>
  renderToString(() => (
    <OrderTracker
      class="mine"
      steps={steps}
      step="nearby"
      title="Nearby"
      detail={(window) => `${window}, 4 stops before you`}
      window={[at("13:35"), at("14:30")]}
      promised={[at("12:00"), at("17:00")]}
      notes={[{ time: at("13:10"), text: "In the van with Jonas" }]}
      timeZone="Europe/Berlin"
      locale="en-GB"
      {...more}
    />
  )).then(plain);

test("order tracker SSR: opened in the middle, everything is there", async () => {
  const html = await order();
  assert.match(html, /class="order-tracker mine"/);
  assert.match(html, /data-parcel="packed"/);
  assert.match(html, /data-close=""/);
  assert.match(html, /13:35–14:30, 4 stops before you/);
  assert.match(html, /--order-place:\s*0\.6667/);
  assert.equal(html.match(/data-reached=""/g)?.length, 3);
  assert.equal(html.match(/aria-current="step"/g)?.length, 1);
  assert.match(html, /<time [^>]*dateTime="2026-12-29T12:10:00\.000Z"[^>]*>Tue 13:10<\/time>/i);
  assert.equal(html.match(/data-order-note=""/g)?.length, 3);
  assert.match(html, /<span[^>]*>14<\/span>/);
});

test("order tracker SSR: delivered, late, failed, without a window", async () => {
  assert.match(await order({ step: "home" }), /data-parcel="delivered"/);
  assert.match(await order({ status: "late" }), /data-status="late"/);
  assert.match(await order({ step: "home", status: "failed" }), /data-parcel="packed"/);
  const html = await order({ step: null, window: null, detail: "We write to you" });
  assert.match(html, /data-parcel="open"/);
  assert.match(html, /class="order-tracker__axis"[^>]*data-none=""/);
});

test("a style that is made again keeps what the behaviour has written", () => {
  const now: Record<string, string> = { "--order-place": "0.6667" };
  const element = { style: { getPropertyValue: (name: string) => now[name] ?? "" } } as unknown as HTMLElement;
  const first = { "--order-place": "0", "--order-from": "0.1" };
  assert.deepEqual(keptStyle(element, first), { "--order-place": "0.6667", "--order-from": "0.1" });
  assert.deepEqual(keptStyle(null, first), first);
});
