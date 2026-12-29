// Server-target suite: GlowLine is an empty, hidden layer that says its state.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { GlowLine } from "../src/components/glow-line/index.ts";

test("glow-line SSR: an empty decorative layer with its default motion", async () => {
  const html = await renderToString(() => <GlowLine class="own" />);
  assert.match(html, /class="effect glow-line own"/);
  assert.match(html, /aria-hidden="true"/);
  assert.match(html, /data-motion="rotate"/);
  assert.doesNotMatch(html, /canvas|data-paused|data-active|data-status/);
});

test("glow-line SSR: status, paused and hidden are readable from CSS", async () => {
  const html = await renderToString(() => <GlowLine status="success" isPaused isActive={false} motion="none" />);
  assert.match(html, /data-status="success"/);
  assert.match(html, /data-paused="true"/);
  assert.match(html, /data-active="false"/);
  assert.match(html, /data-motion="none"/);
});
