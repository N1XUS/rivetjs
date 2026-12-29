// DOM suite: the tooltip and the tab stop of `ActivityGrid` when something changes while they are in use.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
const { render, flush } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { ActivityGrid } = await import("../src/components/activity-grid/index.ts");

const W = window as unknown as { PointerEvent: typeof PointerEvent; KeyboardEvent: typeof KeyboardEvent };
const wait = (ms = 30) => new Promise((done) => setTimeout(done, ms));
const tips = () => [...document.querySelectorAll("[data-slot=activity-grid-tooltip]")];

async function mount(view: () => unknown) {
  const mounted = render(view as never);
  const root = mounted.container as Element;
  document.body.append(root);
  await flush();
  const day = (date: string) => root.querySelector<HTMLElement>(`[data-date='${date}']`)!;
  const over = (date: string) => day(date).dispatchEvent(new W.PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
  const leave = () => root.querySelector("[data-slot=activity-grid-scroller]")!.dispatchEvent(new W.PointerEvent("pointerleave", { pointerType: "mouse" }));
  const stops = () => [...root.querySelectorAll<HTMLElement>("[role=gridcell][tabindex='0']")].map((cell) => cell.dataset.date);
  const end = () => {
    mounted.unmount();
    root.remove();
  };
  return { root, day, over, leave, stops, end };
}

for (const [name, tooltip] of [
  ["the name of the day", undefined],
  ["content of the app", (day: () => { label: string }) => <b>{day().label}</b>],
] as const) {
  test(`activity grid: a pointer that leaves and comes back at once finds one open tooltip, with ${name}`, async () => {
    const { over, leave, end } = await mount(() => <ActivityGrid data={[{ date: "2026-03-04", count: 1 }]} from="2026-03-01" tooltip={tooltip} />);
    over("2026-03-04");
    await wait();
    leave();
    over("2026-03-02");
    await wait();
    assert.deepEqual(
      tips().map((tip) => [tip.textContent, tip.hasAttribute("data-exiting")]),
      [["Mar 2, 2026: 0", false]],
    );
    // Gone before the box was measured: nothing stays behind.
    over("2026-03-03");
    leave();
    await wait();
    assert.deepEqual(tips(), []);
    end();
    assert.deepEqual(tips(), []);
  });
}

test("activity grid: the grid can go while its tooltip is open", async () => {
  const { over, end } = await mount(() => <ActivityGrid data={[{ date: "2026-03-04", count: 1 }]} from="2026-03-01" />);
  over("2026-03-04");
  await wait();
  assert.equal(tips().length, 1);
  end();
  await wait();
  assert.deepEqual(tips(), []);
});

test("activity grid: the tab stop follows the reader, and falls back when new data leaves their day out", async () => {
  const from = signal("2026-03-01");
  const { day, stops, end } = await mount(() => <ActivityGrid data={[]} from={from()} to="2026-03-31" selectedDate="2026-03-20" />);
  assert.deepEqual(stops(), ["2026-03-20"]);
  day("2026-03-02").click();
  await flush();
  assert.deepEqual(stops(), ["2026-03-02"]);
  from.set("2026-03-10");
  await flush();
  assert.deepEqual(stops(), ["2026-03-20"]);
  from.set("2026-03-25");
  await flush();
  assert.deepEqual(stops(), ["2026-03-31"]);
  end();
});

test("activity grid: right to left the arrows change sides, the other days stay where they are", async () => {
  const { root, day, end } = await mount(() => <ActivityGrid data={[]} from="2026-03-01" to="2026-03-31" dir="rtl" style={{ direction: "rtl" }} />);
  const press = (key: string) => document.activeElement!.dispatchEvent(new W.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  const active = () => (document.activeElement as HTMLElement).dataset.date;
  root.querySelectorAll<HTMLElement>("*").forEach((node) => (node.style.direction = "rtl"));
  day("2026-03-17").focus();
  press("ArrowLeft");
  assert.equal(active(), "2026-03-24");
  press("ArrowRight");
  assert.equal(active(), "2026-03-17");
  press("PageUp");
  assert.equal(active(), "2026-03-03");
  end();
});
