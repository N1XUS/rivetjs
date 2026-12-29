// `scroll-initial-target` on an element without a scrolling ancestor makes Chrome open the whole page scrolled down.
// So every rule that sets it has to name the scrolling list as an ancestor (`[data-scrolls]`).
import { test } from "vitest";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../styles/out/all.css", import.meta.url), "utf8");

test("a first scroll position is set only inside a list that scrolls", () => {
  const selectors = [...css.matchAll(/([^{};]+)\{[^{}]*scroll-initial-target\s*:/g)].map(([, selector]) => selector!.trim());

  assert.ok(selectors.length > 0, "the chosen day of DeliveryPicker opens in view");
  for (const selector of selectors) assert.match(selector, /\[data-scrolls\]\s+\S/, `${selector} would scroll the page`);
});
