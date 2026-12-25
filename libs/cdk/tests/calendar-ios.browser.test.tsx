// iOS takes a tap and a hold right after it for a selection of the number under the finger (usePress `disableTextSelection`).
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, render } from "@rivetjs/runtime/testing";
import { RangeCalendar } from "../calendar/index.tsx";

vi.mock("../platform/index.ts", async (original) => ({ ...(await original<object>()), isIOS: () => true, isWebKit: () => true }));

const send = (type: string) =>
  document
    .querySelector('[data-date="2026-10-20"]')!
    .dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: "touch", pointerId: 1, button: 0, width: 10, height: 10 }));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it.each(["pointerup", "pointercancel"])("no text can be selected while a day is pressed (%s)", (end) => {
  render(() => <RangeCalendar aria-label="Dates" defaultFocusedValue="2026-10-14" />);
  const { style } = document.documentElement;
  expect(style.webkitUserSelect).toBe("");
  send("pointerdown");
  expect(style.webkitUserSelect).toBe("none");
  send(end);
  vi.advanceTimersByTime(1000);
  expect(style.webkitUserSelect).toBe("");
});
