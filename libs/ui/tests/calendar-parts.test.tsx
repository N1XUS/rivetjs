// Where Calendar and RangeCalendar were cut into files: classes that change, the day view, the usual bounds, what stands in a day.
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
const { I18nProvider } = await import("@rivetjs/cdk/i18n-provider");
const { Calendar } = await import("../src/components/calendar/index.ts");
const { RangeCalendar } = await import("../src/components/range-calendar/index.ts");

type DateValue = InstanceType<typeof CalendarDate>;
const DAY = new CalendarDate(2026, 8, 15);
const RANGE = { start: new CalendarDate(2026, 8, 12), end: new CalendarDate(2026, 8, 14) };
const flush = () => new Promise((resolve) => setTimeout(resolve, 20));
const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;
const texts = (selector: string) => [...document.querySelectorAll(selector)].map((element) => element.textContent);
const days = () => [...document.querySelectorAll("[data-date]")].map((element) => element.getAttribute("data-date"));

for (const [name, Part, value] of [
  ["calendar", Calendar, DAY],
  ["range-calendar", RangeCalendar, RANGE],
] as const) {
  const Any = Part as typeof Calendar;

  test(`${name}: classes that change keep the elements`, async () => {
    const extra = signal("one");
    const r = render(() => (
      <Any aria-label="Date" class={extra()} defaultValue={value as never}>
        <Any.Header class={extra()}>
          <Any.Heading class={extra()} />
          <Any.NavButton class={extra()} slot="next" />
        </Any.Header>
        <Any.Grid>{(date: DateValue) => <Any.Cell class={extra()} date={date as never} />}</Any.Grid>
      </Any>
    ));
    const parts = ["", "-header", "-heading", "-nav-button", "-cell"].map((part) => slot(name + part));
    const before = parts.map((part) => part.className);
    for (const cls of before) assert.match(cls, /(^| )one( |$)/);
    extra.set("two");
    await flush();
    assert.deepEqual(
      parts.map((part) => part.className),
      before.map((cls) => cls.replace(/\bone\b/, "two")),
    );
    assert.equal(slot(`${name}-cell`), parts.at(-1));
    r.unmount();
  });

  test(`${name}: two weeks of days begin where the app says, with long names, and page as one`, async () => {
    const r = render(() => (
      <Any aria-label="Date" defaultValue={value as never} firstDayOfWeek="wed" visibleDuration={{ days: 14 }}>
        <Any.NavButton slot="next" />
        <Any.Grid weekdayStyle="long">
          <Any.GridHeader>{(day: string) => <Any.HeaderCell>{day}</Any.HeaderCell>}</Any.GridHeader>
          <Any.GridBody>{(date: DateValue) => <Any.Cell date={date as never} />}</Any.GridBody>
        </Any.Grid>
      </Any>
    ));
    assert.deepEqual(texts("th"), ["Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "Monday", "Tuesday"]);
    assert.match(slot(name).className, new RegExp(`${name}--day-view`));
    const first = days();
    // The row of the first day begins before it, on a Wednesday.
    assert.deepEqual([first[0], first.at(-1), first.length], ["2026-08-05", "2026-08-19", 15]);
    slot(`${name}-nav-button`).click();
    await flush();
    assert.deepEqual([days()[0], days().at(-1), days().length], ["2026-08-19", "2026-09-01", 14]);
    r.unmount();
  });

  test(`${name}: fewer days than a week are drawn by the grid of the cdk, under their own names`, () => {
    const r = render(() => (
      <Any aria-label="Date" defaultValue={value as never} visibleDuration={{ days: 3 }}>
        <Any.Grid>
          <Any.GridHeader>{(day: string) => <Any.HeaderCell>{day}</Any.HeaderCell>}</Any.GridHeader>
          <Any.GridBody>{(date: DateValue) => <Any.Cell date={date as never} />}</Any.GridBody>
        </Any.Grid>
      </Any>
    ));
    assert.match(slot(name).className, new RegExp(`${name}--day-view`));
    assert.equal(days().length, 3);
    assert.deepEqual(texts("th"), name === "calendar" ? ["Fri", "Sat", "Sun"] : ["Wed", "Thu", "Fri"]);
    r.unmount();
  });

  test(`${name}: without bounds the years go from 1900 to 2099, counted in the calendar of the locale`, () => {
    const years = () => [...document.querySelectorAll("[data-year]")].map((cell) => Number(cell.getAttribute("data-year")));
    for (const [locale, from] of [
      ["en-US", 1900],
      ["th-TH-u-ca-buddhist", 2443],
    ] as const) {
      const r = render(() => (
        <I18nProvider locale={locale}>
          <Any aria-label="Date" defaultValue={value as never}>
            <Any.YearPickerGrid>
              <Any.YearPickerGridBody />
            </Any.YearPickerGrid>
          </Any>
        </I18nProvider>
      ));
      assert.equal(years()[0], from, locale);
      assert.equal(years().length, 200, locale);
      r.unmount();
    }
  });
}

test("range-calendar: a day without children shows its number, one with an element shows that", () => {
  const r = render(() => (
    <RangeCalendar aria-label="Dates" defaultValue={RANGE}>
      <RangeCalendar.Grid>
        <RangeCalendar.GridBody>
          {(date: DateValue) => {
            if (date.day !== 13) return <RangeCalendar.Cell date={date as never} />;
            return (
              <RangeCalendar.Cell date={date as never}>
                <i>own</i>
              </RangeCalendar.Cell>
            );
          }}
        </RangeCalendar.GridBody>
      </RangeCalendar.Grid>
    </RangeCalendar>
  ));
  const button = (day: number) => document.querySelector<HTMLElement>(`[data-date="2026-08-${day}"] [data-slot="range-calendar-cell-button"]`)!;
  assert.equal(button(12).textContent, "12");
  assert.equal(button(13).querySelector("i")?.textContent, "own");
  assert.deepEqual(
    [12, 13, 14].map((day) => button(day).getAttribute("data-selected")),
    ["true", null, "true"],
  );
  r.unmount();
});

test("range-calendar: the ends move with a new range", async () => {
  const value = signal<{ start: string; end: string }>({ start: "2026-08-12", end: "2026-08-14" });
  const r = render(() => (
    <RangeCalendar aria-label="Dates" value={value as never}>
      <RangeCalendar.Grid>{(date: DateValue) => <RangeCalendar.Cell date={date as never} />}</RangeCalendar.Grid>
    </RangeCalendar>
  ));
  const ends = () =>
    [...document.querySelectorAll('[data-slot="range-calendar-cell-button"][data-selected]')].map((button) =>
      button.closest("[data-date]")!.getAttribute("data-date"),
    );
  assert.deepEqual(ends(), ["2026-08-12", "2026-08-14"]);
  value.set({ start: "2026-08-20", end: "2026-08-25" });
  await flush();
  assert.deepEqual(ends(), ["2026-08-20", "2026-08-25"]);
  r.unmount();
});
