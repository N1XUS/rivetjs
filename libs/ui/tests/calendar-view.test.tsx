// Months and years over the days while the modules that move them are on their way, and what goes on afterwards.
import { test, vi } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();

const late = vi.hoisted(() => {
  const log: string[] = [];
  const gate = () => {
    let open!: () => void;
    const isOpen = new Promise<void>((resolve) => (open = resolve));
    return { isOpen, open };
  };
  return { log, camera: gate(), opening: gate() };
});
vi.mock("@rivetjs/cdk/calendar/view-motion", async () => {
  await late.camera.isOpen;
  return {
    attachCalendarViewMotion: () => (
      late.log.push("camera"),
      {
        change: (from: string, to: string) => late.log.push(`${from} > ${to}`),
        turn: (_view: unknown, _side: unknown, change: () => void) => change(),
        isMoving: false,
        destroy: () => late.log.push("camera gone"),
      }
    ),
  };
});
vi.mock("@rivetjs/cdk/calendar/opening", async () => {
  await late.opening.isOpen;
  return {
    attachCalendarOpening: () => (
      late.log.push("opening"),
      {
        press: () => late.log.push("press"),
        change: () => late.log.push("change"),
        isMoving: false,
        destroy: () => late.log.push("opening gone"),
      }
    ),
  };
});

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { CalendarDate } = await import("@rivetjs/cdk/date");
const { Calendar } = await import("../src/components/calendar/index.ts");

type DateValue = InstanceType<typeof CalendarDate>;
const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));
const layer = (view: string) => document.querySelector<HTMLElement>(view === "days" ? "[role=grid]" : `[data-calendar-layer=${view}]`)!;
const style = (view: string) => {
  const { opacity, visibility, pointerEvents, transition } = layer(view).style;
  return { opacity, visibility, pointerEvents, transition, isMoving: layer(view).hasAttribute("data-moving") };
};
const AT_REST = { opacity: "", visibility: "", pointerEvents: "", transition: "", isMoving: false };
const title = () => document.querySelector<HTMLElement>('[data-slot="calendar-view-trigger"]')!;
const handle = () => document.querySelector<HTMLElement>('[data-slot="calendar-expand-trigger"]')!;
const pointer = (type: string, target: EventTarget) => target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1 }));

const Views = (props: Record<string, unknown>) => (
  <Calendar aria-label="Date" defaultValue={new CalendarDate(2026, 8, 15)} {...props}>
    <Calendar.ViewTrigger />
    <Calendar.Grid>{(date: DateValue) => <Calendar.Cell date={date as never} />}</Calendar.Grid>
    <Calendar.MonthGrid />
    <Calendar.YearGrid />
  </Calendar>
);
const Week = (props: Record<string, unknown>) => (
  <Calendar aria-label="Date" defaultExpanded={false} defaultValue={new CalendarDate(2026, 8, 15)} {...props}>
    <Calendar.Grid>{(date: DateValue) => <Calendar.Cell date={date as never} />}</Calendar.Grid>
    <Calendar.ExpandTrigger />
  </Calendar>
);

// The order counts: the modules come in the middle of the file, once for all.
test("calendar views: without the module the days stay in the picture for a moment, then the months are there", async () => {
  const r = render(() => <Views />);
  await wait();
  title().click();
  await wait();
  assert.equal(layer("months").hasAttribute("data-open"), true);
  assert.deepEqual(style("days"), { opacity: "1", visibility: "visible", pointerEvents: "", transition: "none", isMoving: false });
  assert.deepEqual(style("months"), { opacity: "0", visibility: "", pointerEvents: "none", transition: "none", isMoving: false });
  title().click();
  await wait();
  assert.equal(style("days").opacity, "1");
  assert.equal(style("years").opacity, "0");
  await wait(300);
  for (const view of ["days", "months", "years"]) assert.deepEqual(style(view), AT_REST, view);
  assert.deepEqual(late.log, []);
  r.unmount();
});

test("calendar views: a calendar that goes while a picture is held gives its elements back as they were", async () => {
  const view = signal("months");
  const r = render(() => <Views view={view} />);
  await wait();
  view.set("days");
  await wait();
  const [days, months] = [layer("days"), layer("months")];
  assert.equal(months.hasAttribute("data-moving"), true);
  assert.equal(months.style.opacity, "1");
  r.unmount();
  assert.equal(months.hasAttribute("data-moving"), false);
  assert.deepEqual([days.style.opacity, months.style.opacity, months.style.visibility], ["", "", ""]);
});

test("calendar views: switched off it holds no picture", async () => {
  const r = render(() => <Views isAnimated={false} />);
  await wait();
  title().click();
  await wait();
  for (const view of ["days", "months"]) assert.deepEqual(style(view), AT_REST, view);
  r.unmount();
});

test("calendar expand: a finger that is down when the module comes is handed over, one that is up again is not", async () => {
  const held = render(() => <Week />);
  await wait();
  pointer("pointerdown", handle());
  await wait();
  assert.deepEqual(late.log, []);
  late.opening.open();
  await wait();
  assert.deepEqual(late.log.splice(0), ["opening", "press"]);
  handle().click();
  await wait();
  assert.equal(handle().getAttribute("aria-expanded"), "true");
  assert.equal(document.querySelectorAll("tbody tr").length > 1, true);
  assert.deepEqual(late.log.splice(0), ["change"]);
  held.unmount();
  assert.deepEqual(late.log.splice(0), ["opening gone"]);
});

test("calendar views: one motion for all layers, told what was seen first and what is there now", async () => {
  const hasYears = signal(true);
  const r = render(() => (
    <Calendar aria-label="Date" defaultValue={new CalendarDate(2026, 8, 15)}>
      <Calendar.ViewTrigger />
      <Calendar.Grid>{(date: DateValue) => <Calendar.Cell date={date as never} />}</Calendar.Grid>
      <Calendar.MonthGrid />
      {hasYears() ? <Calendar.YearGrid /> : null}
    </Calendar>
  ));
  await wait();
  pointer("pointerdown", title());
  title().click();
  await wait();
  late.camera.open();
  await wait();
  assert.deepEqual(late.log.splice(0), ["camera", "days > months"]);
  for (const view of ["days", "months"]) assert.deepEqual(style(view), AT_REST, view);
  hasYears.set(false);
  await wait();
  assert.deepEqual(late.log, []);
  r.unmount();
  assert.deepEqual(late.log.splice(0), ["camera gone"]);
});

test("calendar expand: the title of a week opens its month first, and the handle needs a calendar that opens", async () => {
  const changes: boolean[] = [];
  const r = render(() => (
    <Calendar aria-label="Date" defaultExpanded={false} defaultValue={new CalendarDate(2026, 8, 15)} onExpandedChange={(is) => changes.push(is)}>
      <Calendar.ViewTrigger />
      <Calendar.Grid>{(date: DateValue) => <Calendar.Cell date={date as never} />}</Calendar.Grid>
      <Calendar.MonthGrid />
      <Calendar.ExpandTrigger>{(values) => <b id="own">{values.isExpanded() ? "less" : "more"}</b>}</Calendar.ExpandTrigger>
    </Calendar>
  ));
  const own = () => document.getElementById("own")!.textContent;
  await wait();
  assert.equal(own(), "more");
  title().click();
  await wait();
  assert.deepEqual([own(), layer("months").hasAttribute("data-open")], ["less", false]);
  title().click();
  await wait();
  assert.equal(layer("months").hasAttribute("data-open"), true);
  assert.deepEqual(changes, [true]);
  r.unmount();
  assert.throws(() => render(() => <Calendar.ExpandTrigger />));
  assert.throws(() =>
    render(() => (
      <Calendar aria-label="Date">
        <Calendar.ExpandTrigger />
      </Calendar>
    )),
  );
});
