// Server suite: `LayeredCard` at rest and away, with and without its optional parts.
import { test } from "vitest";
import assert from "node:assert/strict";
import { signal } from "@rivetjs/reactivity";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { LayeredCard } from "../src/components/layered-card/index.ts";

test("layered card SSR: both layers, the title as a button that is closed", async () => {
  const html = await renderToString(() => (
    <LayeredCard class="mine" peek="50cqh">
      <LayeredCard.Back>
        <LayeredCard.Close />
        picture
      </LayeredCard.Back>
      <LayeredCard.Card>
        <LayeredCard.Title>Your trip</LayeredCard.Title>
        days
      </LayeredCard.Card>
    </LayeredCard>
  ));
  assert.match(html, /class="layered-card mine"[^>]*--layered-card-peek:\s*50cqh[^>]*data-position="rest"[^>]*data-away="leave"/);
  assert.match(html, /<div[^>]*data-layer-back[^>]*tabindex="-1"/);
  assert.match(html, /<h2[^>]*data-layer-title[^>]*><button[^>]*aria-expanded="false"/);
  assert.match(html, /<button[^>]*aria-label="Show the card"[^>]*data-layer-close/);
  assert.doesNotMatch(html, /data-layer-bar|data-layer-ring|role="status"/);
});

test("layered card SSR: position from a signal, bar, refresh", async () => {
  const html = await renderToString(() => (
    <LayeredCard
      position={signal<"rest" | "full" | "back">("full")}
      away="fold"
      bar="Balance"
      onRefresh={() => {}}
      labels={{ refresh: "Neu laden" }}
      isRefreshing
    >
      <LayeredCard.Back>chart</LayeredCard.Back>
      <LayeredCard.Card>
        <LayeredCard.Title>Activity</LayeredCard.Title>
      </LayeredCard.Card>
    </LayeredCard>
  ));
  assert.match(html, /data-position="full"[^>]*data-away="fold"[^>]*data-refreshing/);
  assert.match(html, /data-layer-bar[^>]*>Balance/);
  assert.match(html, /data-layer-ring/);
  assert.match(html, /aria-expanded="true"/);
  assert.match(html, /aria-disabled="true"[^>]*>Neu laden<\/button>/);
  assert.match(html, /role="status"[^>]*>Refreshing/);
});
