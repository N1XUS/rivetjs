// DOM suite: `ActivityGrid` keyboard, the shared tooltip, live data.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
const { render, flush } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { ActivityGrid } = await import("../src/components/activity-grid/index.ts");

const W = window as unknown as { PointerEvent: typeof PointerEvent; KeyboardEvent: typeof KeyboardEvent };
const wait = (ms = 30) => new Promise((done) => setTimeout(done, ms));
const key = (name: string, init: KeyboardEventInit = {}) =>
  document.activeElement!.dispatchEvent(new W.KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init }));
const active = () => (document.activeElement as HTMLElement).dataset.date;
const tip = () => document.querySelector("[data-slot=activity-grid-tooltip]");

test("activity grid: arrows, page keys, Home and End", async () => {
  // Sunday 1 February to Tuesday 31 March 2026.
  const r = render(() => <ActivityGrid data={[]} from="2026-02-01" to="2026-03-31" />);
  document.body.append(r.container);
  await flush();
  const last = r.container.querySelector<HTMLElement>("[tabindex='0']")!;
  assert.equal(last.dataset.date, "2026-03-31");
  last.focus();
  const steps: [string, KeyboardEventInit, string][] = [
    ["ArrowUp", {}, "2026-03-30"],
    ["ArrowDown", {}, "2026-03-31"],
    ["ArrowDown", {}, "2026-03-31"],
    ["ArrowLeft", {}, "2026-03-24"],
    ["PageUp", {}, "2026-02-24"],
    ["PageDown", {}, "2026-03-24"],
    ["ArrowRight", {}, "2026-03-31"],
    ["ArrowRight", {}, "2026-03-31"],
    ["Home", {}, "2026-02-03"],
    ["End", {}, "2026-03-31"],
    ["Home", { ctrlKey: true }, "2026-02-01"],
    ["ArrowUp", {}, "2026-02-01"],
    ["End", { ctrlKey: true }, "2026-03-31"],
  ];
  for (const [name, init, date] of steps) {
    key(name, init);
    assert.equal(active(), date, name);
  }
  assert.equal(r.container.querySelectorAll("[role=gridcell][tabindex='0']").length, 1);
  r.unmount();
  (r.container as Element).remove();
});

test("activity grid: one tooltip for pointer and focus, Escape closes it", async () => {
  const r = render(() => <ActivityGrid data={[{ date: "2026-03-04", count: 1200 }]} from="2026-03-01" />);
  document.body.append(r.container);
  await flush();
  const day = r.container.querySelector<HTMLElement>("[data-date='2026-03-04']")!;
  const other = r.container.querySelector<HTMLElement>("[data-date='2026-03-02']")!;
  const over = (el: Element, pointerType = "mouse") => el.dispatchEvent(new W.PointerEvent("pointerover", { bubbles: true, pointerType }));
  over(day, "touch");
  await wait();
  assert.equal(tip(), null);
  over(day);
  await wait();
  assert.equal(tip()!.textContent, "Mar 4, 2026: 1,200");
  over(other);
  await wait();
  assert.equal(document.querySelectorAll("[data-slot=activity-grid-tooltip]").length, 1);
  assert.equal(tip()!.textContent, "Mar 2, 2026: 0");
  r.container.querySelector("[data-slot=activity-grid-scroller]")!.dispatchEvent(new W.PointerEvent("pointerleave", { pointerType: "mouse" }));
  await wait();
  assert.equal(tip(), null);
  day.focus();
  await wait();
  assert.equal(tip()!.textContent, "Mar 4, 2026: 1,200");
  key("Escape");
  await wait();
  assert.equal(tip(), null);
  r.unmount();
  (r.container as Element).remove();
});

test("activity grid: new data repaints the squares", async () => {
  const data = signal([{ date: "2026-03-04", count: 1 }]);
  const r = render(() => <ActivityGrid data={data()} from="2026-03-01" to="2026-03-07" />);
  await flush();
  const day = r.container.querySelector<HTMLElement>("[data-date='2026-03-05']")!;
  assert.equal(day.dataset.level, "0");
  data.set([{ date: "2026-03-05", count: 9 }]);
  await flush();
  assert.equal(day.dataset.level, "1");
  assert.equal(day.getAttribute("aria-label"), "Mar 5, 2026: 9");
  r.unmount();
});

test("activity grid: a day can be pressed, with a pointer, Enter and Space; the selected one is marked and the first tab stop", async () => {
  const picked = signal<string | null>("2026-03-05");
  const log: unknown[] = [];
  let element: HTMLElement | undefined;
  const r = render(() => (
    <ActivityGrid
      ref={(node) => (element = node)}
      data={[
        { date: "2026-03-04", count: 2 },
        { date: "2026-03-04", count: 3 },
      ]}
      from="2026-03-01"
      to="2026-03-07"
      selectedDate={picked()}
      onDayPress={(day) => {
        log.push(day);
        picked.set(day.date);
      }}
    />
  ));
  document.body.append(r.container);
  await flush();
  const root = r.container as Element;
  assert.equal(element, root.querySelector("[data-slot='activity-grid']"));
  const selected = () => [...root.querySelectorAll<HTMLElement>("[aria-selected='true']")].map((day) => day.dataset.date);
  assert.deepEqual(selected(), ["2026-03-05"]);
  assert.equal(root.querySelector<HTMLElement>("[tabindex='0']")!.dataset.date, "2026-03-05");
  root.querySelector<HTMLElement>("[data-date='2026-03-04']")!.click();
  await flush();
  assert.deepEqual([log, selected()], [[{ date: "2026-03-04", count: 5 }], ["2026-03-04"]]);
  key("ArrowUp");
  key("Enter");
  key("ArrowUp");
  key(" ");
  await flush();
  assert.deepEqual(log.slice(1), [
    { date: "2026-03-03", count: 0 },
    { date: "2026-03-02", count: 0 },
  ]);
  assert.deepEqual(selected(), ["2026-03-02"]);
  r.unmount();
  (r.container as Element).remove();
});

test("activity grid: own tooltip follows from day to day; null leaves it out; dayLabel gets the plain date", async () => {
  const data = [
    { date: "2026-03-04", count: 4 },
    { date: "2026-03-05", count: 1 },
  ];
  const r = render(() => (
    <ActivityGrid
      data={data}
      from="2026-03-01"
      dayLabel={(count, _, iso) => `${iso} ${count}`}
      tooltip={(day) => (
        <b id="tip">
          {day().count} on {day().date}, level {day().level}, {day().label}
        </b>
      )}
    />
  ));
  document.body.append(r.container);
  await flush();
  const root = r.container as Element;
  const over = (date: string) =>
    root.querySelector(`[data-date='${date}']`)!.dispatchEvent(new W.PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
  over("2026-03-04");
  await wait();
  const first = document.querySelector("#tip")!;
  assert.equal(first.textContent, "4 on 2026-03-04, level 3, 2026-03-04 4");
  over("2026-03-05");
  await wait();
  assert.equal(tip()!.contains(first), true);
  assert.equal(first.textContent, "1 on 2026-03-05, level 1, 2026-03-05 1");
  r.unmount();
  (r.container as Element).remove();
  const none = render(() => <ActivityGrid data={data} from="2026-03-01" tooltip={null} />);
  document.body.append(none.container);
  await flush();
  (none.container as Element).querySelector<HTMLElement>("[data-date='2026-03-04']")!.focus();
  await wait();
  assert.equal(tip(), null);
  none.unmount();
  (none.container as Element).remove();
});
