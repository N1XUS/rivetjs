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

test("order tracker SSR: own title, stop, note and parcel, without the attributes the cdk writes to", async () => {
  const html = plain(
    await renderToString(() => (
      <OrderTracker
        steps={steps}
        step="nearby"
        title="Nearby"
        window={[at("13:35"), at("14:30")]}
        notes={[{ id: "van", time: at("13:10"), text: "In the van" }]}
        timeZone="Europe/Berlin"
        locale="en-GB"
      >
        <OrderTracker.Header>
          <OrderTracker.Title level={2} aria-label="Order 4417">
            {(state) => <a href="#4417">{state.title()}</a>}
          </OrderTracker.Title>
          <OrderTracker.Detail>{(state) => `Before ${state.to()}`}</OrderTracker.Detail>
        </OrderTracker.Header>
        <OrderTracker.Road
          style={{ "margin-top": "8px" }}
          stops={(stop, index) => (
            <OrderTracker.Stop index={index}>{({ isReached, isCurrent }) => `${stop().id} ${isReached()} ${isCurrent()}`}</OrderTracker.Stop>
          )}
        >
          <OrderTracker.Parcel>{(state) => state.parcel()}</OrderTracker.Parcel>
        </OrderTracker.Road>
        <OrderTracker.Notes count={2}>
          {(note) => <OrderTracker.Note note={note()}>{(state) => `${state.id()} ${state.time()}`}</OrderTracker.Note>}
        </OrderTracker.Notes>
      </OrderTracker>
    )),
  );
  assert.match(html, /<div role="heading" aria-level="2" dir="auto" aria-label="Order 4417" class="order-tracker__title"><a href="#4417">Nearby<\/a><\/div>/);
  assert.match(html, /<p dir="auto" class="order-tracker__detail">Before 14:30<\/p>/);
  assert.match(html, /style="[^"]*--order-place:0\.6667[^"]*margin-top:8px/);
  assert.match(html, /packed true false.*sent true false.*nearby true true.*home false false/s);
  assert.match(html, /class="order-tracker__face"[^>]*>packed</);
  assert.match(html, /van Tue 13:10/);
  assert.doesNotMatch(html, /data-order-(title|detail|label|time|text)|undefined/);
});

test("order tracker SSR: our title and line have a direction of their own", async () => {
  const html = await order();
  assert.match(html, /<div[^>]* dir="auto"[^>]* data-order-title/);
  assert.match(html, /<p[^>]*dir="auto"[^>]* data-order-detail/);
});
