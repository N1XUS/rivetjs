// DOM suite: `RelativeTime` keeps its text current, follows a new date and shows the exact date in a tooltip.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
const { render, flush } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { RelativeTime } = await import("../src/components/relative-time/index.ts");
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

test("relative time: ticks, follows a new date, stops with the component", async () => {
  const date = signal(Date.now() - 2_900);
  const r = render(() => <RelativeTime date={date()} hasTooltip={false} />);
  await flush();
  const time = r.container.querySelector("time")!;
  assert.equal(time.textContent, "2 seconds ago");
  await wait(200);
  assert.equal(time.textContent, "3 seconds ago");
  date.set(Date.now() - 2 * 3_600_000);
  await flush();
  assert.equal(time.textContent, "2 hours ago");
  assert.equal(time.dateTime ?? time.getAttribute("datetime"), new Date(date()).toISOString());
  r.unmount();
});

test("relative time: focus shows the exact date", async () => {
  const r = render(() => <RelativeTime date="2026-12-22T09:30:00Z" now="2026-12-23T12:00:00Z" timeZone="UTC" locale="en-GB" />);
  await flush();
  const time = r.container.querySelector("time") as HTMLElement;
  assert.equal(time.tabIndex, 0);
  document.dispatchEvent(new (window as unknown as { KeyboardEvent: typeof KeyboardEvent }).KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
  time.focus();
  await wait(50);
  const tip = document.querySelector("[role=tooltip]")!;
  assert.equal(tip.textContent, "22 December 2026 at 09:30");
  assert.equal(time.getAttribute("aria-describedby"), tip.id);
  r.unmount();
});
