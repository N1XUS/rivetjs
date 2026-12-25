// Server-target suite: Aurora is an empty, hidden layer that says its state.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { Aurora } from "../src/components/aurora/index.ts";

test("aurora SSR: an empty decorative layer, voice by default", async () => {
  const html = await renderToString(() => <Aurora />);
  assert.match(html, /class="effect aurora"/);
  assert.match(html, /aria-hidden="true"/);
  assert.match(html, /data-motion="voice"/);
  assert.doesNotMatch(html, /canvas|data-paused|data-active|data-status/);
});

test("aurora SSR: state attributes, own class, div attributes; effect props never reach the DOM", async () => {
  const html = await renderToString(() => (
    <Aurora id="a" class="own" motion="pulse" status="thinking" isActive={false} isPaused palette={["red", "blue"]} size={2} dotSize={2} look="pixel" />
  ));
  assert.match(html, /class="effect aurora own"/);
  assert.match(html, /id="a"/);
  assert.match(html, /data-motion="pulse"/);
  assert.match(html, /data-status="thinking"/);
  assert.match(html, /data-active="false"/);
  assert.match(html, /data-paused="true"/);
  assert.doesNotMatch(html, /palette|dotSize|isActive|\ssize=|\slook=/);
});
