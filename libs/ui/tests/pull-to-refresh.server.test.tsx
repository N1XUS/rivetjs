// Server suite: `PullToRefresh` at rest and while it loads.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { PullToRefresh } from "../src/components/pull-to-refresh/index.ts";

test("pull to refresh SSR: parts of the cdk contract, a button, an empty live region", async () => {
  const html = await renderToString(() => <PullToRefresh class="h-80 overflow-y-auto">Rows</PullToRefresh>);
  assert.match(html, /<div[^>]*class="pull-to-refresh h-80 overflow-y-auto"[^>]*data-pull-to-refresh/);
  assert.match(html, /<button[^>]*type="button"[^>]*>Refresh<\/button>/);
  assert.match(html, /<div[^>]*data-pull-indicator[^>]*aria-hidden="true"/);
  assert.match(html, /<circle/);
  assert.match(html, /data-pull-content/);
  assert.match(html, /<span[^>]*role="status"[^>]*>(<!--.*?-->)*<\/span>/);
  assert.doesNotMatch(html, /data-refreshing|aria-busy|style=/);
});

test("pull to refresh SSR: loading from the start, own words and indicator", async () => {
  const html = await renderToString(() => (
    <PullToRefresh isRefreshing isDisabled indicator={<b>logo</b>} labels={{ refresh: "Neu laden", refreshing: "Lädt" }}>
      Rows
    </PullToRefresh>
  ));
  assert.match(html, /data-refreshing/);
  assert.match(html, /aria-busy="true"/);
  assert.match(html, /disabled/);
  assert.match(html, /Neu laden/);
  assert.match(html, /Lädt/);
  assert.match(html, /<b>logo<\/b>/);
  assert.doesNotMatch(html, /<circle/);
});
