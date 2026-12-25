// Server suite: `SwipeActions` at rest.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { SwipeActions } from "../src/components/swipe-actions/index.ts";

test("swipe actions SSR: closed row, parts of the cdk contract, reachable actions", async () => {
  const html = await renderToString(() => (
    <SwipeActions class="mine">
      <SwipeActions.Start>
        <SwipeActions.Action color="accent" aria-label="Pin Nora">
          Pin
        </SwipeActions.Action>
      </SwipeActions.Start>
      <SwipeActions.End>
        <SwipeActions.Action color="danger" isDisabled>
          Delete
        </SwipeActions.Action>
      </SwipeActions.End>
      <SwipeActions.Content>Nora</SwipeActions.Content>
    </SwipeActions>
  ));
  assert.match(html, /<div[^>]*class="swipe-actions mine"[^>]*data-swipe-actions/);
  assert.match(html, /data-swipe-side="start"/);
  assert.match(html, /data-swipe-side="end"/);
  assert.match(html, /<button[^>]*swipe-actions__action--accent[^>]*>/);
  assert.match(html, /<button[^>]*swipe-actions__action--danger[^>]*disabled/);
  assert.match(html, /type="button"/);
  assert.match(html, /data-swipe-action-label/);
  assert.match(html, /data-swipe-content/);
  assert.doesNotMatch(html, /data-open|data-swiping|aria-hidden|tabindex/);
});

test("swipe actions SSR: default colour", async () => {
  const html = await renderToString(() => <SwipeActions.Action>More</SwipeActions.Action>);
  assert.match(html, /swipe-actions__action--default/);
});
