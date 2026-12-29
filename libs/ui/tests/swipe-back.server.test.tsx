// Server suite: `SwipeBack` at rest, open and closed.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { SwipeBack } from "../src/components/swipe-back/index.ts";

const page = (isOpen?: boolean) =>
  renderToString(() => (
    <SwipeBack class="mine" isOpen={isOpen}>
      <SwipeBack.Under>List</SwipeBack.Under>
      <SwipeBack.Page aria-label="Note">
        <SwipeBack.Button />
        <SwipeBack.Layer shift="-38%" grow={1.12} fade={0.5}>
          Picture
        </SwipeBack.Layer>
      </SwipeBack.Page>
    </SwipeBack>
  ));
const tag = (html: string, slot: string) => html.match(new RegExp(`<[a-z]+[^>]*data-slot="${slot}"[^>]*>`))![0];

test("swipe back SSR: open unless told otherwise, the covered page is inert", async () => {
  for (const html of [await page(), await page(true)]) {
    assert.match(tag(html, "swipe-back"), /class="swipe-back mine"/);
    assert.match(tag(html, "swipe-back"), /data-open/);
    assert.match(tag(html, "swipe-back-under"), / inert/);
    assert.doesNotMatch(tag(html, "swipe-back-page"), / inert/);
  }
});

test("swipe back SSR: closed", async () => {
  const html = await page(false);
  assert.doesNotMatch(tag(html, "swipe-back"), /data-open|data-swiping/);
  assert.doesNotMatch(tag(html, "swipe-back-under"), / inert/);
  assert.match(tag(html, "swipe-back-page"), / inert/);
});

test("swipe back SSR: button and layer", async () => {
  const html = await page();
  assert.match(tag(html, "swipe-back-button"), /type="button"/);
  assert.match(tag(html, "swipe-back-button"), /aria-label="Back"/);
  assert.match(tag(html, "swipe-back-button"), /swipe-back__button--plain/);
  assert.match(tag(html, "swipe-back-layer"), /data-shift="-38%"/);
  assert.match(tag(html, "swipe-back-layer"), /data-grow="1.12"/);
  assert.match(tag(html, "swipe-back-layer"), /data-fade="0.5"/);
  assert.match(tag(html, "swipe-back-dim"), /aria-hidden="true"/);
});
