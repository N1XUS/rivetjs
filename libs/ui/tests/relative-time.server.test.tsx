// Server suite: `RelativeTime` prints the text for the server's `now`, or the date itself without one.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { RelativeTime } from "../src/components/relative-time/index.ts";

const NOW = "2026-12-23T12:00:00Z";
const textOf = (html: string) => html.replace(/<[^>]*>/g, "");

test("relative time SSR: text, machine date, tab stop only with the tooltip", async () => {
  const html = await renderToString(() => <RelativeTime date="2026-12-23T11:57:00Z" now={NOW} class="mine" />);
  assert.match(html, /<time[^>]*datetime="2026-12-23T11:57:00\.000Z"/i);
  assert.match(html, /class="relative-time mine"/);
  assert.match(html, /tabindex="0"/i);
  assert.equal(textOf(html), "3 minutes ago");
  const plain = await renderToString(() => <RelativeTime date={Date.UTC(2026, 11, 22)} now={NOW} hasTooltip={false} timeZone="UTC" format="short" />);
  assert.doesNotMatch(plain, /tabindex/i);
  assert.equal(textOf(plain), "yesterday");
});

test("relative time SSR: no `now` prints the date; a broken date prints nothing", async () => {
  const html = await renderToString(() => <RelativeTime date="2026-12-23T11:57:00Z" hasTooltip={false} dateFormat={{ dateStyle: "medium" }} />);
  assert.equal(textOf(html), "Dec 23, 2026");
  const broken = await renderToString(() => <RelativeTime date="soon" now={NOW} hasTooltip={false} />);
  assert.equal(textOf(broken), "");
  assert.doesNotMatch(broken, /datetime=/i);
});
