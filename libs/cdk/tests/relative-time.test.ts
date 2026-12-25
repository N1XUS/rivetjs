// Relative time: unit choice, moment of the next change, words, and the one timer of the page (happy-dom, fake clock).
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Window } from "happy-dom";

import { followRelativeTime, formatRelativeTime, relativeTimeOf } from "../relative-time/index.tsx";

const NOW = Date.UTC(2026, 11, 23, 12, 0, 0);
const S = 1000;
const M = 60 * S;
const H = 60 * M;
const D = 24 * H;

let hidden = false;
beforeEach(() => {
  const window = new Window();
  hidden = false;
  Object.defineProperty(window.document, "hidden", { configurable: true, get: () => hidden });
  vi.stubGlobal("document", window.document);
  vi.useFakeTimers({ now: NOW });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("the largest whole unit wins, in both directions", () => {
  const text = (offset: number) => formatRelativeTime(NOW + offset, NOW);
  expect([-400, -S, -59 * S, -M, -59 * M, -H, -25 * H, -8 * D, -40 * D, -400 * D].map(text)).toEqual([
    "now",
    "1 second ago",
    "59 seconds ago",
    "1 minute ago",
    "59 minutes ago",
    "1 hour ago",
    "1 day ago",
    "1 week ago",
    "1 month ago",
    "1 year ago",
  ]);
  expect([400, 90 * S, 3 * H, 2 * D].map(text)).toEqual(["now", "in 1 minute", "in 3 hours", "in 2 days"]);
});

test("locale, length, smallest unit, date forms", () => {
  expect(formatRelativeTime(NOW - 5 * M, NOW, { locale: "uk" })).toBe("5 хвилин тому");
  expect(formatRelativeTime(NOW - 5 * M, NOW, { format: "short" })).toBe("5 min. ago");
  expect(formatRelativeTime(NOW - 40 * S, NOW, { smallestUnit: "minute" })).toBe("now");
  expect(formatRelativeTime("2026-12-23T11:00:00Z", new Date(NOW))).toBe("1 hour ago");
  expect(formatRelativeTime("not a date", NOW)).toBe("");
});

test("a time zone turns days into calendar days", () => {
  // 13:00 two calendar days before is 47 hours ago.
  const date = NOW - 47 * H;
  expect(formatRelativeTime(date, NOW)).toBe("1 day ago");
  expect(formatRelativeTime(date, NOW, { timeZone: "UTC" })).toBe("2 days ago");
  expect(formatRelativeTime(NOW - 30 * H, NOW, { timeZone: "UTC" })).toBe("yesterday");
  expect(formatRelativeTime(NOW + 30 * H, NOW, { timeZone: "UTC" })).toBe("tomorrow");
});

test("`changesIn` is the first moment with another answer", () => {
  for (const options of [{}, { smallestUnit: "minute" as const }, { timeZone: "Europe/Kyiv" }])
    for (const offset of [-300, -S, -61 * S, -M * 59.5, -H * 5.2, -D * 1.4, -D * 6.9, -D * 9, 700, 45 * S, M, 61 * S, H * 1.5, D * 1.2, D * 3.7]) {
      const date = NOW + offset;
      const { changesIn } = relativeTimeOf(date, NOW, options);
      const text = (now: number) => formatRelativeTime(date, now, options);
      expect(changesIn).toBeGreaterThan(0);
      expect(text(NOW + changesIn - 1), `${offset} before the change`).toBe(text(NOW));
      expect(text(NOW + changesIn), `${offset} at the change`).not.toBe(text(NOW));
    }
});

test("one timer for all followers, set for the nearest change", () => {
  const seen: string[] = [];
  const stops = [
    followRelativeTime(NOW - 3 * D, (text) => seen.push(text)),
    followRelativeTime(NOW - 10 * M, (text) => seen.push(text)),
    followRelativeTime(NOW - 2 * H, (text) => seen.push(text)),
  ];
  expect(seen).toEqual(["3 days ago", "10 minutes ago", "2 hours ago"]);
  expect(vi.getTimerCount()).toBe(1);
  vi.advanceTimersByTime(M - 1);
  expect(seen).toHaveLength(3);
  vi.advanceTimersByTime(1);
  expect(seen.at(-1)).toBe("11 minutes ago");
  expect(vi.getTimerCount()).toBe(1);
  stops[1]!();
  // The minute is gone from the plan: next is the hour.
  vi.advanceTimersByTime(58 * M);
  expect(seen).toHaveLength(4);
  vi.advanceTimersByTime(M);
  expect(seen.at(-1)).toBe("3 hours ago");
  for (const stop of stops) stop();
  expect(vi.getTimerCount()).toBe(0);
});

test("no timer in a hidden tab, up to date when it is shown", () => {
  const seen: string[] = [];
  const stop = followRelativeTime(NOW - 5 * S, (text) => seen.push(text));
  hidden = true;
  document.dispatchEvent(new (document.defaultView as unknown as { Event: typeof Event }).Event("visibilitychange"));
  expect(vi.getTimerCount()).toBe(0);
  vi.setSystemTime(NOW + 10 * M);
  hidden = false;
  document.dispatchEvent(new (document.defaultView as unknown as { Event: typeof Event }).Event("visibilitychange"));
  expect(seen).toEqual(["5 seconds ago", "10 minutes ago"]);
  expect(vi.getTimerCount()).toBe(1);
  stop();
});

test("a clock behind the server's does not put the past in the future", () => {
  const seen: string[] = [];
  const stop = followRelativeTime(NOW + 2 * M, (text) => seen.push(text), { now: NOW + 5 * M });
  expect(seen).toEqual(["3 minutes ago"]);
  stop();
});

test("far dates do not overflow the timer", () => {
  const seen: string[] = [];
  const stop = followRelativeTime(NOW - 800 * D, (text) => seen.push(text));
  vi.advanceTimersByTime(30 * D);
  expect(seen).toEqual(["2 years ago"]);
  expect(vi.getTimerCount()).toBe(1);
  stop();
});
