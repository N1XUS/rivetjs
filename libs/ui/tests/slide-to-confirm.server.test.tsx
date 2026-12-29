// Server suite: `SlideToConfirm` at rest.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { SlideToConfirm } from "../src/components/slide-to-confirm/index.ts";

test("slide to confirm SSR: a slider at 0 with a name, parts of the cdk contract, an empty live region", async () => {
  const html = await renderToString(() => <SlideToConfirm class="mine" label="Slide to pay $12" labels={{ action: "Pay $12", done: "Paid" }} />);
  assert.match(html, /<div[^>]*class="slide-to-confirm slide-to-confirm--accent mine"[^>]*data-slide-to-confirm/);
  const slider = html.match(/<div[^>]*role="slider"[^>]*>/)?.[0] ?? "";
  assert.match(slider, /aria-label="Slide to pay \$12"/);
  assert.match(slider, /aria-valuenow="0"/);
  assert.match(slider, /aria-valuemax="100"/);
  assert.match(slider, /tabindex="0"/i);
  for (const part of ["half", "label", "text", "hint", "fill", "action", "thumb", "result", "result-label"])
    assert.match(html, new RegExp(`data-slide-${part}`));
  assert.match(html, /<span[^>]*role="status"[^>]*>(<!--.*?-->)*<\/span>/);
  assert.doesNotMatch(html, /data-state|data-active|data-failed|data-slide-letters/);
});

test("slide to confirm SSR: colour, disabled", async () => {
  const html = await renderToString(() => <SlideToConfirm label="Slide to delete" labels={{ action: "Delete" }} color="danger" isDisabled />);
  assert.match(html, /slide-to-confirm--danger/);
  assert.match(html, /aria-disabled="true"/);
  assert.match(html, /tabindex="-1"/i);
});
