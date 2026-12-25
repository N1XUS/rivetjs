// Server suite: `IndexRail` at rest.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { IndexRail } from "../src/components/index-rail/index.ts";

test("index rail SSR: a named group with one button per section and one tab stop", async () => {
  const html = await renderToString(() => <IndexRail class="mine" sections={["A", { value: "num", label: "#", name: "Numbers" }]} />);
  assert.match(html, /<div[^>]*class="index-rail mine"[^>]*data-index-rail/);
  assert.match(html, /--index-rail-count:\s*2/);
  assert.match(html, /role="group"[^>]*aria-label="Sections"/);
  assert.match(html, /<button[^>]*--index-rail-index:\s*0[^>]*data-index-letter="A"[^>]*tabindex="0"[^>]*aria-label="A"/i);
  assert.match(html, /<button[^>]*--index-rail-index:\s*1[^>]*data-index-letter="num"[^>]*tabindex="-1"[^>]*aria-label="Numbers"/i);
  assert.match(html, />#</);
  assert.doesNotMatch(html, /data-open|data-shown|data-disabled/);
});

test("index rail SSR: disabled", async () => {
  const html = await renderToString(() => <IndexRail isDisabled aria-label="Months" sections={["J"]} />);
  assert.match(html, /data-disabled/);
  assert.match(html, /aria-label="Months"/);
  assert.match(html, /<button[^>]*disabled/);
});
