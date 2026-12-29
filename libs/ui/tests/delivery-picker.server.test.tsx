// Server suite: `DeliveryPicker` with its choice, its goal and its fields.
import { readFileSync } from "node:fs";
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { DeliveryPicker } from "../src/components/delivery-picker/index.ts";
import type { DeliveryWay } from "../src/components/delivery-picker/index.ts";

const plain = (html: string) => html.replace(/<!--.*?-->/g, "");
const door: DeliveryWay = {
  id: "door",
  label: "To the door",
  days: [
    { date: "2026-12-28", price: 490 },
    { date: "2026-12-29", price: 290 },
    { date: "2026-12-30", price: 0, isClosed: true },
  ],
  options: [
    { id: "noon", label: "12 to 17" },
    { id: "evening", label: "18 to 21", extra: 200 },
  ],
};
const shop: DeliveryWay = { ...door, id: "shop", label: "Pick up" };

test("delivery picker SSR: days and options are fields of a form", async () => {
  const html = await renderToString(() => (
    <DeliveryPicker class="mine" ways={[door, shop]} defaultValue={{ date: "2026-12-29", option: "evening" }} currency="EUR" locale="en-US" name="delivery" />
  )).then(plain);
  assert.match(html, /class="delivery-picker mine"/);
  assert.equal(html.match(/name="delivery\.date"/g)?.length, 3);
  assert.equal(html.match(/name="delivery\.option"/g)?.length, 2);
  assert.match(html, /name="delivery\.way" value="door"/);
  assert.match(html, /aria-label="Tuesday, December 29, €2\.90"/);
  assert.match(html, /aria-label="Wednesday, December 30, no delivery"/);
  assert.match(html, /--delivery-day:\s*1/);
  assert.match(html, /--delivery-option-column:\s*1/);
  assert.match(html, /Tuesday, Dec 29, 18 to 21/);
  assert.match(html, /€4\.90/);
  assert.match(html, /Pick up/);
  assert.doesNotMatch(html, /delivery-picker__goal/);
});

test("delivery picker SSR: free from the goal on, with the old prices", async () => {
  const html = await renderToString(() => <DeliveryPicker ways={[door]} goal={5000} spent={5000} currency="EUR" locale="en-US" />).then(plain);
  assert.match(html, /data-free=""/);
  assert.match(html, /<label [^>]*data-free=""/);
  assert.match(html, /Delivery is on us/);
  assert.match(html, /<s [^>]*data-shown=""[^>]*>4\.90<\/s>/);
  assert.doesNotMatch(html, /delivery-picker__ways/);
});

test("delivery picker SSR: the same price every day, and no day at all", async () => {
  const even = { ...door, days: door.days.map((day) => ({ ...day, price: 300 })) };
  assert.match(await renderToString(() => <DeliveryPicker ways={[even]} />), /data-even=""/);
  const none = { ...door, days: door.days.map((day) => ({ ...day, isClosed: true })) };
  const html = await renderToString(() => <DeliveryPicker ways={[none]} />);
  assert.match(html, /data-none=""/);
  assert.doesNotMatch(html, / checked/);
});

test("delivery picker SSR: faces, words and dates of an app", async () => {
  const html = await renderToString(() => (
    <DeliveryPicker
      ways={[door, shop]}
      currency="EUR"
      locale="en-US"
      labels={{ closed: "off" }}
      formatDay={(date, part) => (date === "2026-12-28" && part !== "number" ? "Today" : undefined)}
    >
      <DeliveryPicker.Goal>
        <DeliveryPicker.GoalText class="mine" />
      </DeliveryPicker.Goal>
      <DeliveryPicker.Days>
        {(day) => (
          <DeliveryPicker.Day class="own" day={day()}>
            {day().price === "off" ? <i>closed</i> : <DeliveryPicker.DayNumber />}
          </DeliveryPicker.Day>
        )}
      </DeliveryPicker.Days>
      <DeliveryPicker.Summary>
        <DeliveryPicker.Cost />
        <DeliveryPicker.Chosen />
      </DeliveryPicker.Summary>
    </DeliveryPicker>
  )).then(plain);
  assert.match(html, /<p[^>]*class="delivery-picker__goal-text mine"/);
  assert.doesNotMatch(html, /delivery-picker__(goal-track|option|weekday|well|ways)/);
  assert.equal(html.match(/class="delivery-picker__day own"/g)?.length, 3);
  // The third day has no number, so there is none in the circle either.
  assert.match(html, /data-delivery-lit=""[^>]*><span>28<\/span><span>29<\/span><span><\/span><\/span>/);
  assert.match(html, /aria-label="Today, €4\.90"/);
  assert.match(html, /€4\.90<\/span><span[^>]*>Today, 12 to 17/);
  await assert.rejects(
    renderToString(() => <DeliveryPicker.Cost />),
    /DeliveryPicker\.Cost outside DeliveryPicker/,
  );
});

test("a row that wakes up inside a click does not take the choice back", () => {
  // A row of a resumed page runs with its first event. With a bare `click` (VoiceOver on a Mac, voice control) the browser has checked the
  // radio by then, and `checked={…}` would write what stood there before.
  const source = ["day.tsx", "options.tsx"].map((file) => readFileSync(new URL(`../src/components/delivery-picker/${file}`, import.meta.url), "utf8")).join("");
  assert.equal(source.match(/type="radio"/g)?.length, 2);
  assert.equal(source.match(/\bdefaultChecked=/g)?.length, 2);
  assert.doesNotMatch(source, /\bchecked=/);
});
