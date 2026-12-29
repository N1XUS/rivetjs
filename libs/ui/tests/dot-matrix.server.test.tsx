// Server-target suite: DotMatrix is an empty, hidden layer that says its state.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { DotMatrix } from "../src/components/dot-matrix/index.ts";

test("dot-matrix SSR: an empty decorative layer with its default motion", async () => {
  const html = await renderToString(() => <DotMatrix class="own" />);
  assert.match(html, /class="effect dot-matrix own"/);
  assert.match(html, /aria-hidden="true"/);
  assert.match(html, /data-motion="voice"/);
  assert.doesNotMatch(html, /canvas|data-paused|data-active|data-status/);
});

test("dot-matrix SSR: status, paused and hidden are readable from CSS", async () => {
  const html = await renderToString(() => <DotMatrix status="success" isPaused isActive={false} motion="none" />);
  assert.match(html, /data-status="success"/);
  assert.match(html, /data-paused="true"/);
  assert.match(html, /data-active="false"/);
  assert.match(html, /data-motion="none"/);
});
