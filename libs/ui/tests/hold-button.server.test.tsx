// Server suite: `HoldButton` at rest.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { HoldButton } from "../src/components/hold-button/index.ts";

test("hold button SSR: a button with one label, an empty fill, an empty live region", async () => {
  const html = await renderToString(() => (
    <HoldButton class="mine" labels={{ hint: "Hold to delete" }}>
      Delete project
    </HoldButton>
  ));
  const button = html.match(/<button[^>]*>/)?.[0] ?? "";
  assert.match(button, /type="button"/);
  assert.match(button, /class="hold-button hold-button--danger hold-button--md hold-button--fill mine"/);
  assert.match(button, /aria-description="Hold to delete"/);
  assert.match(button, /data-hold-button/);
  assert.match(html, /<span[^>]*aria-hidden="true"[^>]*data-hold-fill/);
  assert.equal(html.match(/Delete project/g)?.length, 1);
  assert.match(html, /<span[^>]*role="status"[^>]*>(<!--.*?-->)*<\/span>/);
  assert.doesNotMatch(html, /data-state|data-active|data-hold-ring/);
});

test("hold button SSR: ring, colour, size, disabled", async () => {
  const html = await renderToString(() => (
    <HoldButton variant="ring" color="accent" size="lg" isDisabled aria-label="Stop">
      x
    </HoldButton>
  ));
  assert.match(html, /hold-button--accent hold-button--lg hold-button--ring/);
  assert.match(html, /<button[^>]*disabled/);
  assert.match(html, /data-hold-ring="first"/);
  assert.match(html, /data-hold-ring="second"/);
  assert.doesNotMatch(html, /data-hold-fill/);
});
