// Server suite: `SwipeReply` and its quote at rest.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { SwipeReply } from "../src/components/swipe-reply/index.ts";

test("swipe reply SSR: parts of the cdk contract, two named buttons, no bar", async () => {
  const html = await renderToString(() => (
    <SwipeReply class="mine" isOwn onReply={() => {}}>
      Coffee first?
    </SwipeReply>
  ));
  assert.match(html, /<div[^>]*class="swipe-reply swipe-reply--own mine"[^>]*data-swipe-reply/);
  assert.match(html, /data-reply-content/);
  assert.match(html, /data-reply-arrow[^>]*aria-hidden="true"/);
  assert.match(html, /<button[^>]*aria-label="Reply"[^>]*aria-describedby="([^"]+)"/);
  assert.match(html, /<button[^>]*aria-label="React"[^>]*aria-expanded="false"/);
  assert.doesNotMatch(html, /data-reaction-bar|data-reaction-badge|data-selectable|data-open/);
});

test("swipe reply SSR: a reaction is there from the start, parts that are off are left out", async () => {
  const html = await renderToString(() => <SwipeReply defaultReaction="heart">Hi</SwipeReply>);
  assert.match(html, /data-reaction-badge="heart"/);
  assert.match(html, /role="img"[^>]*aria-label="Heart"/);
  assert.match(html, /aria-label="React, now Heart"/);
  assert.doesNotMatch(html, /aria-label="Reply"/);
  const none = await renderToString(() => <SwipeReply reactions={[]}>Hi</SwipeReply>);
  assert.doesNotMatch(none, /<button/);
});

test("swipe reply quote SSR: closed and open", async () => {
  const closed = await renderToString(() => <SwipeReply.Quote text={null} />);
  assert.match(closed, /data-reply-quote/);
  assert.doesNotMatch(closed, /data-open/);
  const open = await renderToString(() => <SwipeReply.Quote text="Coffee first?" author="Ola" dismissLabel="Never mind" />);
  assert.match(open, /data-open/);
  assert.match(open, /Ola/);
  assert.match(open, /Coffee first\?/);
  assert.match(open, /aria-label="Never mind"/);
});
