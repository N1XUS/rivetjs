// Server suite: `AnimatedNumber` prints the final number, formatted as `NumberValue` does.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { AnimatedNumber } from "../src/components/animated-number/index.ts";

const textOf = (html: string) => html.replace(/<[^>]*>/g, "");

test("animated number SSR: final text, prefix and suffix, no stage", async () => {
  const html = await renderToString(() => (
    <AnimatedNumber value={1284.5} style="currency" currency="USD" prefix="from" suffix="/ month" class="mine" aria-label="Price" />
  ));
  assert.match(html, /class="animated-number mine"/);
  assert.match(html, /aria-label="Price"/);
  assert.equal(textOf(html), "from$1,284.50/ month");
  assert.doesNotMatch(html, /data-text-stage|data-negative/);
});

test("animated number SSR: accessor, locale, negative", async () => {
  const html = await renderToString(() => <AnimatedNumber value={() => -1284.5} locale="de-DE" />);
  assert.equal(textOf(html), "-1.284,5");
  assert.match(html, /data-negative="true"/);
});
