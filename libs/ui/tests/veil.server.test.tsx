// Server-target suite: Veil is an empty, hidden layer that says which side stays clear.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { Veil } from "../src/components/veil/index.ts";

test("veil SSR: decorative layer, clear on the start side", async () => {
  const html = await renderToString(() => <Veil class="own" />);
  assert.match(html, /class="effect veil own"/);
  assert.match(html, /aria-hidden="true"/);
  assert.match(html, /data-fade="start"/);
  assert.doesNotMatch(html, /canvas/);
});

test("veil SSR: options do not leak into the markup", async () => {
  const html = await renderToString(() => <Veil fade="none" isPaused isActive={false} colors={["red"]} intensity={0.4} speed={2} isInteractive={false} />);
  assert.match(html, /data-fade="none"/);
  assert.match(html, /data-paused="true"/);
  assert.match(html, /data-active="false"/);
  assert.doesNotMatch(html, /colors|intensity|speed|isInteractive/);
});
