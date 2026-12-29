// The list of years of a calendar: every key, what the app may stop, where the focus goes, years of the app's own count, function children.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();

// A cancelled animation rejects `finished`. Browsers count that as handled, happy-dom does not.
const animate = Element.prototype.animate;
Element.prototype.animate = function (...args) {
  const animation = animate.apply(this, args);
  animation.finished.catch(() => {});
  return animation;
};

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { CalendarDate } = await import("@rivetjs/cdk/date");
const { Calendar } = await import("../src/components/calendar/index.ts");

type DateValue = InstanceType<typeof CalendarDate>;
const flush = () => new Promise((resolve) => setTimeout(resolve, 40));
const list = () => document.querySelector<HTMLElement>('[data-slot="calendar-year-picker-grid"]')!;
const year = (value: number) => document.querySelector<HTMLElement>(`[data-year="${value}"]`)!;
const trigger = () => document.querySelector<HTMLElement>('[data-slot="calendar-year-picker-trigger"]')!;
const title = () => document.querySelector<HTMLElement>('[data-slot="calendar-heading"]')!.textContent;
/** The year that the focus is on. */
const active = () => Number(document.activeElement?.getAttribute("data-year"));
/** The years Tab goes to. */
const stops = () => [...document.querySelectorAll("[data-year]:not([tabindex])")].map((cell) => Number(cell.getAttribute("data-year")));
const press = (key: string) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  (document.activeElement ?? document.body).dispatchEvent(event);
  return event.defaultPrevented;
};

const YearList = (props: Record<string, unknown>) => (
  <>
    <Calendar.Heading />
    <Calendar.Grid>{(date: DateValue) => <Calendar.Cell date={date as never} />}</Calendar.Grid>
    <Calendar.YearPickerGrid {...props}>
      <Calendar.YearPickerGridBody />
    </Calendar.YearPickerGrid>
  </>
);
const Trigger = () => (
  <Calendar.YearPickerTrigger>
    <Calendar.YearPickerTriggerHeading />
  </Calendar.YearPickerTrigger>
);
const Years = (props: Record<string, unknown>) => (
  <Calendar
    aria-label="Date"
    defaultValue={new CalendarDate(2026, 8, 15)}
    maxValue={new CalendarDate(2030, 12, 31)}
    minValue={new CalendarDate(2020, 1, 1)}
    {...props}
  />
);

test("year picker: arrows, Home and End move the focus and the tab stop, and leave the ends to the browser", async () => {
  const r = render(() => (
    <Years>
      <Trigger />
      <YearList />
    </Years>
  ));
  trigger().click();
  await flush();
  assert.equal(active(), 2026);
  const seen: [string, number, boolean][] = [];
  for (const key of [
    "ArrowRight",
    "ArrowDown",
    "ArrowDown",
    "ArrowRight",
    "ArrowLeft",
    "ArrowUp",
    "Home",
    "ArrowLeft",
    "ArrowUp",
    "End",
    "a",
    "Tab",
    "PageDown",
  ]) {
    const isPrevented = press(key);
    seen.push([key, active(), isPrevented]);
    assert.deepEqual(stops(), [active()], key);
  }
  assert.deepEqual(seen, [
    ["ArrowRight", 2027, true],
    ["ArrowDown", 2030, true],
    ["ArrowDown", 2030, false],
    ["ArrowRight", 2030, false],
    ["ArrowLeft", 2029, true],
    ["ArrowUp", 2026, true],
    ["Home", 2020, true],
    ["ArrowLeft", 2020, false],
    ["ArrowUp", 2020, false],
    ["End", 2030, true],
    ["a", 2030, false],
    ["Tab", 2030, false],
    ["PageDown", 2030, false],
  ]);
  r.unmount();
});

test("year picker: from right to left, the arrow to the right goes to the year before", async () => {
  const r = render(() => (
    <Years>
      <Trigger />
      <YearList style={{ direction: "rtl" }} />
    </Years>
  ));
  trigger().click();
  await flush();
  const seen: [string, number][] = [];
  for (const key of ["ArrowRight", "ArrowLeft", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"]) {
    press(key);
    seen.push([key, active()]);
  }
  assert.deepEqual(seen, [
    ["ArrowRight", 2025],
    ["ArrowLeft", 2026],
    ["ArrowLeft", 2027],
    ["ArrowDown", 2030],
    ["ArrowUp", 2027],
    ["Home", 2020],
    ["End", 2030],
  ]);
  r.unmount();
});

test("year picker: a key that the app has handled does nothing more", async () => {
  const keys: string[] = [];
  const onKeyDown = (event: KeyboardEvent) => {
    keys.push(event.key);
    if (event.key !== "End") event.preventDefault();
  };
  const r = render(() => (
    <Years>
      <Trigger />
      <YearList onKeyDown={onKeyDown} />
    </Years>
  ));
  trigger().click();
  await flush();
  press("ArrowRight");
  press("Escape");
  assert.equal(active(), 2026);
  assert.equal(list().getAttribute("data-open"), "true");
  press("End");
  assert.equal(active(), 2030);
  assert.deepEqual(keys, ["ArrowRight", "Escape", "End"]);
  r.unmount();
});

test("year picker: the focus goes back to the title, and without one to the day", async () => {
  const withTitle = render(() => (
    <Years>
      <Trigger />
      <YearList />
    </Years>
  ));
  trigger().click();
  await flush();
  assert.equal(press("Escape"), true);
  await flush();
  assert.equal(document.activeElement, trigger());
  withTitle.unmount();

  const open = signal(false);
  const without = render(() => (
    <Years isYearPickerOpen={open}>
      <YearList />
    </Years>
  ));
  open.set(true);
  await flush();
  assert.equal(active(), 2026);
  press("Escape");
  await flush();
  assert.equal(open(), false);
  assert.match(document.activeElement?.getAttribute("aria-label") ?? "", /August 15, 2026/);
  open.set(true);
  await flush();
  year(2028).click();
  await flush();
  assert.equal(open(), false);
  // As upstream: the years count from the bounds and take their month.
  assert.equal(title(), "December 2028");
  without.unmount();
});

test("year picker: closed before the next frame it takes no focus", async () => {
  const open = signal(false);
  const r = render(() => (
    <Years isYearPickerOpen={open}>
      <Trigger />
      <YearList />
    </Years>
  ));
  trigger().focus();
  open.set(true);
  await Promise.resolve();
  open.set(false);
  await flush();
  assert.equal(document.activeElement, trigger());
  r.unmount();
});

test("year picker: another number of years, and the first one takes over when the active one is gone", async () => {
  const count = signal(5);
  const r = render(() => (
    <Calendar aria-label="Date" defaultValue={new CalendarDate(2026, 8, 15)} defaultYearPickerOpen>
      <Calendar.Grid>{(date: DateValue) => <Calendar.Cell date={date as never} />}</Calendar.Grid>
      <Calendar.YearPickerGrid format={{ year: "2-digit" }} visibleYears={count()}>
        <Calendar.YearPickerGridBody />
      </Calendar.YearPickerGrid>
    </Calendar>
  ));
  await flush();
  const years = () => [...document.querySelectorAll("[data-year]")].map((cell) => Number(cell.getAttribute("data-year")));
  assert.deepEqual(years(), [2024, 2025, 2026, 2027, 2028]);
  assert.equal(year(2026).textContent, "26");
  press("Home");
  assert.deepEqual(stops(), [2024]);
  count.set(3);
  await flush();
  assert.deepEqual(years(), [2025, 2026, 2027]);
  assert.deepEqual(stops(), [2025]);
  r.unmount();
});

test("year picker: function children of the title, its arrow and a year follow the calendar", async () => {
  const r = render(() => (
    <Calendar aria-label="Date" defaultValue={new CalendarDate(2026, 8, 15)} maxValue={new CalendarDate(2028, 1, 1)} minValue={new CalendarDate(2025, 1, 1)}>
      <Calendar.YearPickerTrigger>
        <Calendar.YearPickerTriggerHeading>{(values) => <b id="words">{values.monthYear}</b>}</Calendar.YearPickerTriggerHeading>
        <Calendar.YearPickerTriggerIndicator>{(values) => <i id="arrow">{values.isOpen ? "up" : "down"}</i>}</Calendar.YearPickerTriggerIndicator>
      </Calendar.YearPickerTrigger>
      <Calendar.Grid>{(date: DateValue) => <Calendar.Cell date={date as never} />}</Calendar.Grid>
      <Calendar.YearPickerGrid>
        <Calendar.YearPickerGridBody>
          {(values) => (
            <button class="own" data-on={values.isSelected} type="button" onClick={() => values.selectYear()}>
              {values.formattedYear}
              {values.isOpen ? "!" : ""}
            </button>
          )}
        </Calendar.YearPickerGridBody>
      </Calendar.YearPickerGrid>
    </Calendar>
  ));
  const own = () => [...document.querySelectorAll<HTMLElement>(".own")];
  const text = (id: string) => document.getElementById(id)!.textContent;
  assert.deepEqual([text("words"), text("arrow")], ["August 2026", "down"]);
  assert.deepEqual(
    own().map((cell) => cell.textContent),
    ["2025", "2026", "2027", "2028"],
  );
  trigger().click();
  await flush();
  assert.deepEqual([text("arrow"), own()[2]!.textContent], ["up", "2027!"]);
  own()[2]!.click();
  await flush();
  assert.deepEqual([text("words"), text("arrow")], ["January 2027", "down"]);
  assert.deepEqual(
    own().map((cell) => cell.hasAttribute("data-on") && cell.getAttribute("data-on") !== "false"),
    [false, false, true, false],
  );
  r.unmount();
});
