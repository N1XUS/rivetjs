// Server suite: `LivePill` at rest.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { LivePill } from "../src/components/live-pill/index.ts";

test("live pill SSR: one scene shows, the others are hidden, parts of the cdk contract", async () => {
  const html = await renderToString(() => (
    <LivePill class="mine" aria-label="Player" defaultScene="both">
      <LivePill.Part pull={{ from: "small", to: "open" }}>
        <LivePill.Scene name="small both" label="Playing" to="open" pressLabel="Open the player">
          <LivePill.Item name="cover">art</LivePill.Item>
        </LivePill.Scene>
        <LivePill.Scene name="open" label="Playing Low Sun">
          <LivePill.Action name="main" color="danger" icon="i">
            Stop
          </LivePill.Action>
          <LivePill.Action name="next" isDisabled aria-label="Next" />
        </LivePill.Scene>
      </LivePill.Part>
    </LivePill>
  ));
  assert.match(html, /<div[^>]*class="live-pill mine"[^>]*data-scenes[^>]*data-scene="both"/);
  assert.match(html, /aria-label="Player"/);
  assert.match(html, /data-scene-pull="small open"/);
  const scenes = html.match(/<div[^>]*data-scene-name[^>]*>/g)!;
  assert.equal(scenes.length, 2);
  assert.doesNotMatch(scenes[0]!, / hidden/);
  assert.match(scenes[0]!, /aria-label="Playing"/);
  assert.match(scenes[1]!, / hidden/);
  assert.match(html, /<button[^>]*data-scene-press[^>]*aria-label="Open the player"/);
  assert.match(html, /<div[^>]*data-scene-item="cover"/);
  assert.match(html, /<button[^>]*live-pill__action--danger[^>]*data-scene-box/);
  assert.match(html, /data-scene-surface[^>]*aria-hidden="true"/);
  assert.match(html, /<button[^>]*data-scene-item="next"[^>]*disabled/);
  assert.match(html, /role="status"/);
  assert.doesNotMatch(html, /data-moving/);
});

test("live pill SSR: a controlled scene, and a part without a scene for it", async () => {
  const html = await renderToString(() => (
    <LivePill scene="music">
      <LivePill.Part>
        <LivePill.Scene name="music">Song</LivePill.Scene>
      </LivePill.Part>
      <LivePill.Part>
        <LivePill.Scene name="timer">4:12</LivePill.Scene>
      </LivePill.Part>
    </LivePill>
  ));
  const scenes = html.match(/<div[^>]*data-scene-name[^>]*>/g)!;
  assert.doesNotMatch(scenes[0]!, / hidden/);
  assert.match(scenes[1]!, / hidden/);
  assert.doesNotMatch(html, /<button/);
});
