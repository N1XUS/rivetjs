// Months on a strip and the gliding day mark (`@rivetjs/cdk/calendar/motion`), with real pointer and key events.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signal } from "@rivetjs/reactivity";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { I18nProvider } from "../i18n/i18n-provider.tsx";
import { Calendar, CalendarCell, CalendarGrid, CalendarGridBody, CalendarGridHeader, CalendarHeaderCell, CalendarHeading } from "../calendar/index.tsx";
import type { CalendarProps } from "../calendar/index.tsx";
import { attachCalendarMotion } from "../calendar/motion.ts";
import type { CalendarMotion } from "../calendar/index.tsx";
import { Button } from "../button/index.tsx";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const settle = async () => {
  for (let i = 0; i < 3; i++) await flush();
};
const until = async (condition: () => unknown, ms = 3000) => {
  const end = performance.now() + ms;
  while (!condition()) {
    if (performance.now() > end) throw new Error(`not in time: ${condition}`);
    await wait(10);
  }
};
const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const $$ = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const body = (i = 0) => $$("table > tbody:not([inert])")[i]!;
const panes = () => $$("table > tbody[inert]");
/** How far the month is from its place. */
const away = (i = 0) => body(i).getBoundingClientRect().left - body(i).parentElement!.getBoundingClientRect().left;
const firstDay = (i = 0) => body(i).querySelector("[data-date]:not([data-outside-month])")!.getAttribute("data-date");
const cell = (date: string) => $(`table > tbody:not([inert]) [data-date="${date}"]:not([data-outside-month])`);
const next = () => $("button[slot=next]").click();
const previous = () => $("button[slot=previous]").click();
/** Nothing of the motion is left anywhere. */
const isAtRest = () => !motion!.isMoving && !panes().length && !$$("[data-mark-away]").length;
const styles = () => $$("#stage *").flatMap((element) => (element.closest("header") ? [] : (element.getAttribute("style") ?? [])));
let known = new Set<string>();
const leftovers = () => styles().filter((style) => !known.has(style));

/** The words of the title take a little longer than the months. */
const clean = async () => {
  await until(() => !leftovers().length, 600).catch(() => undefined);
  expect(leftovers()).toEqual([]);
};

const CSS_TEXT = `
#stage { width: 252px; font: 14px/20px sans-serif; }
#stage table { display: flex; flex-direction: column; border-spacing: 0; touch-action: pan-y; }
#stage thead, #stage tbody { display: grid; grid-template-columns: repeat(7, 1fr); }
#stage tr { display: contents; }
#stage th, #stage td { padding: 0; }
#stage td > div { height: 36px; }
#stage [data-selected] { background: rgb(0, 0, 255); color: rgb(255, 255, 255); border-radius: 18px; }
#stage .row { display: flex; gap: 20px; width: 524px; }
#stage .row > * { width: 252px; }
#stage:has(.row) { width: 620px; }
`;

let motion: CalendarMotion | undefined;
let sheet: HTMLStyleElement;
const options: { isDisabled?: boolean; isSwipeable?: boolean } = {};
const attach = (state: Parameters<typeof attachCalendarMotion>[0]) => (motion = attachCalendarMotion(state, options));

beforeEach(() => {
  sheet = document.head.appendChild(document.createElement("style"));
  sheet.textContent = CSS_TEXT;
});
afterEach(() => {
  cleanup();
  sheet.remove();
  motion = undefined;
  delete options.isDisabled;
  delete options.isSwipeable;
});

type Options = Partial<Omit<CalendarProps<never>, "selectionMode">> & { selectionMode?: "multiple"; locale?: string; isDouble?: boolean };
async function mount({ locale = "en-GB", isDouble, ...props }: Options = {}) {
  const grid = (months?: number) => (
    <CalendarGrid offset={months ? { months } : undefined}>
      <CalendarGridHeader>{(day) => <CalendarHeaderCell>{day}</CalendarHeaderCell>}</CalendarGridHeader>
      <CalendarGridBody>{(date) => <CalendarCell date={date} />}</CalendarGridBody>
    </CalendarGrid>
  );
  render(() => (
    <I18nProvider locale={locale}>
      <div id="stage" dir={locale.startsWith("ar") ? "rtl" : "ltr"}>
        <Calendar aria-label="Date" defaultFocusedValue="2026-10-14" motion={attach} {...(props as object)}>
          <header>
            <Button slot="previous">‹</Button>
            <CalendarHeading />
            <Button slot="next">›</Button>
          </header>
          {isDouble ? (
            <div class="row">
              {grid()}
              {grid(1)}
            </div>
          ) : (
            grid()
          )}
          <p id="below">below</p>
        </Calendar>
      </div>
    </I18nProvider>
  ));
  await settle();
  known = new Set(styles());
}

const send = (target: EventTarget, type: string, x: number, y: number, more: PointerEventInit = {}) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      pointerId: 7,
      pointerType: "touch",
      isPrimary: true,
      button: 0,
      buttons: 1,
      width: 10,
      height: 10,
      clientX: x,
      clientY: y,
      ...more,
    }),
  );
/** A finger that goes sideways over the days, in steps of a frame. */
async function finger(dx: number, { steps = 6, hold = 0, lift = true, at = "2026-10-14", dy = 0 } = {}) {
  const target = document.contains(cell(at)) ? cell(at) : body().querySelector<HTMLElement>("[data-date]")!;
  const box = body().parentElement!.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + 90;
  send(target, "pointerdown", x, y);
  for (let i = 1; i <= steps; i++) {
    await wait(16);
    send(target, "pointermove", x + (dx * i) / steps, y + (dy * i) / steps);
  }
  if (hold) await wait(hold);
  const up = () => send(target, "pointerup", x + dx, y + dy, { buttons: 0 });
  if (lift) up();
  return up;
}

describe("months", () => {
  it("slide in from the side time comes from, and leave nothing behind", async () => {
    await mount();
    next();
    await settle();
    expect(firstDay()).toBe("2026-11-01");
    expect(away()).toBeGreaterThan(120);
    expect(panes()).toHaveLength(1);
    expect(panes()[0]!.querySelector("[data-date], [id]")).toBeNull();
    await until(isAtRest);
    expect(away()).toBeCloseTo(0, 0);
    await clean();
    previous();
    await settle();
    expect(away()).toBeLessThan(-120);
    await until(isAtRest);
    expect(firstDay()).toBe("2026-10-01");
  });

  // `before` is read by a real clock, so a very late frame may miss it. A wrong start fails every time.
  it("turn round from where they are", { retry: 2 }, async () => {
    await mount();
    next();
    await wait(90);
    const before = away();
    previous();
    await flush();
    // Back to the first moment of the new way: how late this line runs on a busy machine does not count.
    const moves = document.getAnimations();
    for (const move of moves) {
      move.pause();
      move.currentTime = 0;
    }
    // October is where it was seen as a picture: one month to the left of November.
    expect(Math.abs(away() - (before - 252))).toBeLessThan(40);
    for (const move of moves) move.play();
    await until(isAtRest);
    expect(firstDay()).toBe("2026-10-01");
    await clean();
  });

  it("make one long way of five quick presses", async () => {
    await mount();
    for (let i = 0; i < 5; i++) {
      next();
      await wait(30);
    }
    expect(away()).toBeGreaterThan(252);
    expect(panes().length).toBeGreaterThan(1);
    await until(isAtRest);
    expect(firstDay()).toBe("2027-03-01");
    await clean();
  });

  it("take one step to a far month", async () => {
    const focused = signal("2026-10-14");
    await mount({ focusedValue: focused as never, defaultFocusedValue: undefined });
    const active = document.activeElement;
    focused.set("2031-02-03");
    await settle();
    expect(away()).toBeGreaterThan(120);
    expect(away()).toBeLessThanOrEqual(253);
    expect(document.activeElement).toBe(active);
    await until(isAtRest);
    expect(firstDay()).toBe("2031-02-01");
  });

  it("give what is below its final place in the layout at once and move it there", async () => {
    // October 2026 has five weeks from Monday, November six.
    await mount();
    const from = $("#below").getBoundingClientRect().top;
    next();
    await settle();
    expect(body().querySelectorAll("tr")).toHaveLength(6);
    expect(Math.abs($("#below").getBoundingClientRect().top - from)).toBeLessThan(12);
    expect(
      $("table")
        .getAnimations()
        .every((animation) => (animation.effect as KeyframeEffect).getKeyframes().every((frame) => !("marginBottom" in frame))),
    ).toBe(true);
    await until(isAtRest);
    expect($("#below").getBoundingClientRect().top - from).toBeCloseTo(36, 0);
  });

  it("change the real height in a painted box", async () => {
    await mount();
    $("#stage").style.background = "white";
    const from = $("#stage").offsetHeight;
    next();
    await wait(60);
    const between = $("#stage").offsetHeight;
    expect(between).toBeGreaterThanOrEqual(from);
    expect(between).toBeLessThan(from + 36);
    await until(isAtRest);
    expect($("#stage").offsetHeight).toBe(from + 36);
  });

  it("move over each other with two grids: the second takes the place of the first", async () => {
    await mount({ isDouble: true, visibleDuration: { months: 2 }, pageBehavior: "single" });
    expect([firstDay(0), firstDay(1)]).toEqual(["2026-10-01", "2026-11-01"]);
    next();
    await settle();
    expect([firstDay(0), firstDay(1)]).toEqual(["2026-11-01", "2026-12-01"]);
    // Nothing is to be seen beside the grids.
    const row = $$("table").map((table) => table.getBoundingClientRect());
    $$("table").forEach((table, i) => {
      const [, right, , left] = table.style.clipPath.match(/-?[\d.]+(?=px)/g)!.map(Number);
      expect(row[i]!.left + left!).toBeCloseTo(row[0]!.left, 0);
      expect(row[i]!.right - right!).toBeCloseTo(row[1]!.right, 0);
    });
    // November starts where the second grid is: a few frames later it is still nearer to it than to its own place.
    expect(body(0).getBoundingClientRect().left).toBeGreaterThan((row[0]!.left + row[1]!.left) / 2);
    expect(panes()).toHaveLength(1);
    await until(isAtRest);
    next();
    await until(isAtRest);
    previous();
    await until(isAtRest);
    await clean();
  });

  it("move the other way in right-to-left", async () => {
    await mount({ locale: "ar-EG-u-ca-gregory" });
    next();
    await settle();
    expect(away()).toBeLessThan(-120);
    await until(isAtRest);
  });

  it("change at once when switched off", async () => {
    options.isDisabled = true;
    await mount();
    next();
    await settle();
    expect(panes()).toHaveLength(0);
    expect(away()).toBeCloseTo(0, 0);
    expect(firstDay()).toBe("2026-11-01");
  });

  for (const [name, props] of Object.entries<Options>({
    "a week": { visibleDuration: { weeks: 1 } },
    "three days": { visibleDuration: { days: 3 } },
    "six weeks always": { weeksInMonth: 6 } as never,
    "Sunday first": { firstDayOfWeek: "sun" },
    "the Hebrew calendar": { locale: "he-IL-u-ca-hebrew" },
    "the Buddhist calendar": { locale: "th-TH-u-ca-buddhist" },
    "the Islamic calendar": { locale: "ar-SA-u-ca-islamic-umalqura" },
    "read-only": { isReadOnly: true },
    invalid: { isInvalid: true, defaultValue: "2026-10-14" as never },
    "several days chosen": { selectionMode: "multiple", defaultValue: ["2026-10-14", "2026-10-20"] as never },
  }))
    it(`slide with ${name}`, async () => {
      await mount(props);
      const from = body().querySelector("[data-date]")!.getAttribute("data-date");
      next();
      await settle();
      expect(Math.abs(away())).toBeGreaterThan(150);
      await until(isAtRest);
      expect(body().querySelector("[data-date]")!.getAttribute("data-date")).not.toBe(from);
      await clean();
      previous();
      await until(isAtRest);
      expect(body().querySelector("[data-date]")!.getAttribute("data-date")).toBe(from);
    });
});

describe("keys", () => {
  it("past the edge move the strip, focus is in the month that comes", async () => {
    await mount({ defaultFocusedValue: "2026-10-31" });
    cell("2026-10-31").focus();
    cell("2026-10-31").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
    await settle();
    await until(() => document.activeElement?.getAttribute("data-date") === "2026-11-01");
    expect(document.activeElement!.closest("[inert]")).toBeNull();
    expect(motion!.isMoving).toBe(true);
    await until(isAtRest);
    expect(document.activeElement!.getAttribute("data-date")).toBe("2026-11-01");
  });
});

describe("finger", () => {
  it("pulls the next month in one to one and lets it fly on", async () => {
    const changes: string[] = [];
    await mount({ onChange: ((value: unknown) => changes.push(String(value))) as never });
    const up = await finger(-120, { lift: false });
    // The way to the threshold does not count.
    expect(away()).toBeLessThan(-80);
    expect(away()).toBeGreaterThan(-121);
    expect(firstDay()).toBe("2026-10-01");
    expect(panes()).toHaveLength(1);
    const seen = panes()[0]!.getBoundingClientRect().left;
    up();
    // The same picture: no frame has passed.
    for (let i = 0; i < 20; i++) await Promise.resolve();
    expect(firstDay()).toBe("2026-11-01");
    expect(Math.abs(body().getBoundingClientRect().left - seen)).toBeLessThan(4);
    await until(isAtRest);
    expect(changes).toEqual([]);
    await clean();
  });

  it("goes back after a short pull that stopped", async () => {
    await mount();
    await finger(-70, { hold: 140 });
    await until(isAtRest);
    expect(firstDay()).toBe("2026-10-01");
    await clean();
  });

  it("throws the month on with a short quick flick", async () => {
    await mount();
    await finger(60, { steps: 3 });
    await until(isAtRest);
    expect(firstDay()).toBe("2026-09-01");
  });

  it("counts every quick swipe, however far the last month still has to go", async () => {
    await mount();
    for (let i = 0; i < 4; i++) {
      await finger(-60, { steps: 3 });
      await wait(20);
    }
    await until(isAtRest);
    expect(firstDay()).toBe("2027-02-01");
    // And back, caught on the way.
    await finger(-60, { steps: 3 });
    await wait(20);
    await finger(60, { steps: 3 });
    await finger(60, { steps: 3 });
    await until(isAtRest);
    expect(firstDay()).toBe("2027-01-01");
    await clean();
  });

  it("still chooses a day with a tap, also right after a slide", async () => {
    const changes: string[] = [];
    await mount({ onChange: ((value: unknown) => changes.push(String(value))) as never });
    const tap = (date: string) => {
      const target = cell(date);
      const { left, top } = target.getBoundingClientRect();
      send(target, "pointerdown", left + 5, top + 5);
      send(target, "pointerup", left + 5, top + 5, { buttons: 0 });
    };
    next();
    await wait(60);
    tap("2026-11-10");
    // The strip was far from its place: the touch was for the strip.
    expect(changes).toEqual([]);
    await until(isAtRest);
    tap("2026-11-10");
    expect(changes).toEqual(["2026-11-10"]);
  });

  it("leaves up and down to the page", async () => {
    await mount();
    await finger(12, { dy: 80 });
    await settle();
    expect(firstDay()).toBe("2026-10-01");
    expect(panes()).toHaveLength(0);
  });

  it("meets resistance at the last month", async () => {
    await mount({ maxValue: "2026-10-31" as never });
    const up = await finger(-150, { lift: false });
    expect(away()).toBeLessThan(-30);
    expect(away()).toBeGreaterThan(-60);
    expect(panes()).toHaveLength(0);
    up();
    await until(isAtRest);
    expect(firstDay()).toBe("2026-10-01");
  });

  it("does nothing when switched off, with a mouse, or in something that scrolls sideways", async () => {
    options.isSwipeable = false;
    await mount();
    await finger(-150);
    expect(firstDay()).toBe("2026-10-01");
    options.isSwipeable = true;
    $("#stage").style.cssText = "width:150px;overflow-x:auto";
    $("#stage").firstElementChild!.setAttribute("style", "width:252px");
    await finger(-150);
    expect(firstDay()).toBe("2026-10-01");
  });

  it("survives anything in any order", async () => {
    await mount({ defaultValue: "2026-10-14" as never });
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 40; i++) {
      const pick = random();
      if (pick < 0.3) next();
      else if (pick < 0.55) previous();
      else if (pick < 0.75) await finger((random() - 0.5) * 300, { steps: 3 });
      else body().querySelectorAll<HTMLElement>("[data-date]:not([data-outside-month])")[Math.floor(random() * 28)]!.click();
      await wait(random() * 80);
    }
    await until(isAtRest);
    await clean();
    expect(away()).toBeCloseTo(0, 0);
    expect($$("table > tbody")).toHaveLength(1);
    expect(body().children.length).toBe(body().querySelectorAll("tr").length);
  });
});

describe("day mark", () => {
  it("glides over a light copy of the numbers and turns on its way", async () => {
    await mount({ defaultValue: "2026-10-06" as never });
    cell("2026-10-09").click();
    await settle();
    const window = body().querySelector<HTMLElement>(":scope > div[inert]")!;
    expect(window).not.toBeNull();
    expect(cell("2026-10-09").hasAttribute("data-mark-away")).toBe(true);
    // The copies lie exactly over the days.
    await wait(50);
    const copy = [...window.querySelectorAll<HTMLElement>("[data-selected]")].find((each) => each.textContent!.trim() === "8")!;
    if (!copy) throw new Error(window.outerHTML);
    expect(copy.getBoundingClientRect().left).toBeCloseTo(cell("2026-10-08").getBoundingClientRect().left, 0);
    const x = window.getBoundingClientRect().left;
    cell("2026-10-05").click();
    await settle();
    expect(Math.abs(body().querySelector(":scope > div[inert]")!.getBoundingClientRect().left - x)).toBeLessThan(25);
    await until(isAtRest);
    expect(body().querySelector(":scope > div[inert]")).toBeNull();
    expect($$("[data-selected]").map((each) => each.dataset.date)).toEqual(["2026-10-05"]);
  });

  it("grows and shrinks in place with several days", async () => {
    await mount({ selectionMode: "multiple", defaultValue: ["2026-10-06"] as never });
    cell("2026-10-09").click();
    cell("2026-10-06").click();
    await settle();
    expect(body().querySelectorAll(":scope > div[inert]")).toHaveLength(2);
    await until(isAtRest);
    expect($$("[data-selected]").map((each) => each.dataset.date)).toEqual(["2026-10-09"]);
  });
});

// Safari shows a running animation several ms ahead of `performance.now()`.
describe("what is caught or turned on its way goes on from the next frame", () => {
  const xOf = (transform: string): number => new DOMMatrixReadOnly(transform).e;
  const flight = (element: HTMLElement): Keyframe[] => (element.getAnimations().at(-1)!.effect as KeyframeEffect).getKeyframes() as Keyframe[];
  /** Where a flight is `ms` after its start. */
  const at = (frames: Keyframe[], ms: number): number => {
    const place = ms * 0.06;
    const [a, b] = [xOf(String(frames[Math.floor(place)]!.transform)), xOf(String(frames[Math.floor(place) + 1]!.transform))];
    return a + (b - a) * (place - Math.floor(place));
  };
  let now = 0;
  beforeEach(() => {
    now = performance.now();
    vi.spyOn(performance, "now").mockImplementation(() => now);
  });
  afterEach(() => void vi.restoreAllMocks());
  /** Keyframes begin with the next picture. Here that is this moment of the clock. */
  const begin = (): void => {
    for (const animation of document.getAnimations()) animation.startTime = now;
  };

  it("the months, by a press and by a finger", async () => {
    await mount();
    next();
    await settle();
    begin();
    const first = flight(body());
    now += 80;
    next();
    await settle();
    begin();
    const second = flight(body());
    expect(xOf(String(second[0]!.transform))).toBeCloseTo(at(first, 80 + 1000 / 60) + 252, 1);
    now += 80;
    const { left, top } = body().parentElement!.getBoundingClientRect();
    send(body().querySelector("[data-date]")!, "pointerdown", left + 100, top + 90);
    expect(xOf(body().style.transform)).toBeCloseTo(at(second, 80 + 1000 / 60), 1);
    send(body().querySelector("[data-date]")!, "pointerup", left + 100, top + 90, { buttons: 0 });
    vi.restoreAllMocks();
    await until(isAtRest);
  });

  it("the mark", async () => {
    await mount({ defaultValue: "2026-10-05" as never });
    cell("2026-10-10").click();
    await settle();
    const window = body().querySelector<HTMLElement>(":scope > div[inert]")!;
    begin();
    const first = flight(window);
    now += 60;
    cell("2026-10-06").click();
    await settle();
    expect(xOf(String(flight(window)[0]!.transform))).toBeCloseTo(at(first, 60 + 1000 / 60), 1);
    vi.restoreAllMocks();
    await until(isAtRest);
  });
});

describe("title", () => {
  it.each([
    ["later months come from below", "2026-10-14", "next", 1],
    ["earlier ones from above", "2026-10-14", "previous", -1],
    ["also over the end of a year", "2026-12-14", "next", 1],
    ["and back over it, where the number gets smaller", "2027-01-14", "previous", -1],
  ] as const)("%s", async (_, defaultFocusedValue, slot, side) => {
    await mount({ defaultFocusedValue });
    $(`button[slot=${slot}]`).click();
    const title = $("header h2");
    /** Where the letters come from: the others stand in their place at the start. */
    const from = () =>
      title.getAnimations({ subtree: true }).flatMap((animation) => {
        const time = animation.currentTime;
        animation.currentTime = 0;
        const y = new DOMMatrix(getComputedStyle((animation.effect as KeyframeEffect).target!).transform).m42;
        animation.currentTime = time;
        return Math.abs(y) > 1 ? [Math.sign(y)] : [];
      });
    await until(() => from().length);
    expect(new Set(from())).toEqual(new Set([side]));
  });

  it("keeps the old words for a picture, then turns to the new ones", async () => {
    await mount();
    const title = $("header h2");
    next();
    await Promise.resolve();
    expect(title.textContent).toBe("October 2026");
    await until(() => title.firstChild!.textContent === "November 2026");
    await until(() => title.textContent === "November 2026");
  });
});

// Whatever the styles are: the first moment of a motion looks as before it, the last one as after it.
const MATRIX: Record<string, string> = {
  "as it is": "",
  Georgia: "#stage { font-family: Georgia, serif; }",
  "mono 13": "#stage { font: 13px/18px Menlo, monospace; }",
  "24 bold": "#stage { width: 420px; font: 700 24px/30px sans-serif; } #stage td > div { height: 48px; }",
  "spaced .2em": "#stage { letter-spacing: .2em; }",
  "days of 28": "#stage { width: 196px; } #stage td > div { height: 28px; }",
  "days of 56": "#stage { width: 392px; } #stage td > div { height: 56px; }",
  "gaps and paddings": "#stage tbody { gap: 5px 3px; padding: 7px 2px 11px; } #stage table { padding: 3px 9px 13px; gap: 6px; margin: 8px 0 14px; }",
  "days with thick borders": "#stage td > div { border: 4px solid rgb(200, 0, 0, .5); border-radius: 0; padding: 2px; box-sizing: border-box; }",
  "half transparent marks": "#stage [data-selected] { background: rgb(0, 0, 255, .3); box-shadow: 0 2px 6px rgb(0, 0, 0, .4); border-radius: 50%; }",
  "a framed grid": "#stage table { border: 3px solid rgb(0, 120, 0); background: rgb(240, 240, 220); border-radius: 12px; padding: 6px; }",
  "a grid of its own height": "#stage table { height: 330px; }",
  "room for six weeks": "#stage tbody { min-height: 216px; align-content: start; }",
  "looks on the cells around": "#stage td { font-size: 1.25em; padding: 1px 2px; } #stage td[aria-selected=true] > div { font-weight: 700; }",
  "right to left": "#stage { direction: rtl; }",
  "zoom 1.25": "#stage { zoom: 1.25; }",
  "scaled around": "#stage { transform: scale(1.13); transform-origin: 0 0; }",
  "between pixels": "#stage { width: 251.3px; margin: .37px 0 0 .41px; } #stage td > div { height: 35.7px; }",
};
const hold = (at: 0 | 1): void => {
  for (const animation of document.getAnimations()) {
    animation.pause();
    animation.currentTime = at ? Number(animation.effect!.getComputedTiming().endTime) - 0.01 : 0;
  }
};
const goOn = (): void => document.getAnimations().forEach((animation) => animation.play());
/** Middle of every day of the month that is seen, by its number, and the edges around. */
const seen = (rows: HTMLElement): Record<string, number[]> => {
  const out: Record<string, number[]> = {};
  for (const day of rows.querySelectorAll<HTMLElement>("td > div")) {
    const { left, top, width, height } = day.getBoundingClientRect();
    if (!day.hasAttribute("data-outside-month")) out[day.textContent!.trim()] = [left + width / 2, top + height / 2, width, height];
  }
  return out;
};
const edges = (): number[] => [$("table").getBoundingClientRect().bottom, $("#below").getBoundingClientRect().top];
const compare = (is: Record<string, number[]>, was: Record<string, number[]>): void => {
  expect(Object.keys(is)).toEqual(Object.keys(was));
  for (const [day, box] of Object.entries(was)) box.forEach((value, i) => expect(Math.abs(is[day]![i]! - value), `${day} ${i}`).toBeLessThan(0.25));
};

describe.each(Object.entries(MATRIX))("with other styles: %s", (_, css) => {
  it("months start and end where they rest", async () => {
    sheet.textContent += css;
    await mount();
    const before = seen(body());
    const [bottom, below] = edges();
    // October has five weeks, November six.
    next();
    await Promise.resolve();
    await Promise.resolve();
    hold(0);
    compare(seen(panes()[0]!), before);
    expect(Math.abs(edges()[0]! - bottom!)).toBeLessThan(0.6);
    expect(Math.abs(edges()[1]! - below!)).toBeLessThan(0.6);
    hold(1);
    const last = seen(body());
    const end = edges();
    goOn();
    await until(isAtRest);
    compare(last, seen(body()));
    edges().forEach((edge, i) => expect(Math.abs(edge - end[i]!)).toBeLessThan(0.6));
    await clean();
  });

  it("the mark starts and ends on its days", async () => {
    sheet.textContent += css;
    await mount({ defaultValue: "2026-10-06" as never });
    const looks = (element: HTMLElement): unknown[] => {
      const { left, top, width, height } = element.getBoundingClientRect();
      const { backgroundColor, borderRadius, boxShadow, borderTopWidth } = getComputedStyle(element);
      return [[left, top, width, height], backgroundColor, borderRadius, boxShadow, borderTopWidth];
    };
    const same = (is: unknown[], was: unknown[]): void => {
      expect(is.slice(1)).toEqual(was.slice(1));
      (was[0] as number[]).forEach((value, i) => expect(Math.abs((is[0] as number[])[i]! - value), `edge ${i}`).toBeLessThan(0.1));
    };
    const words = (element: HTMLElement): unknown[] => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const { left, top, width, height } = range.getBoundingClientRect();
      const { color, fontWeight, fontSize, letterSpacing } = getComputedStyle(element);
      return [[left, top, width, height], color, fontWeight, fontSize, letterSpacing];
    };
    const from = looks(cell("2026-10-06"));
    const word = words(cell("2026-10-06"));
    const travels = (): [look: HTMLElement, copies: HTMLElement[]] => [
      body().querySelector<HTMLElement>(":scope > tr[inert] td > div")!,
      [...body().querySelectorAll<HTMLElement>(":scope > div[inert] td > div")],
    ];
    const copyOf = (day: string): HTMLElement => travels()[1].find((each) => each.textContent!.trim() === day)!;
    cell("2026-10-16").click();
    await Promise.resolve();
    await Promise.resolve();
    hold(0);
    same(looks(travels()[0]), from);
    same(words(copyOf("6")), word);
    hold(1);
    const end = looks(travels()[0]);
    const lastWord = words(copyOf("16"));
    goOn();
    await until(isAtRest);
    same(end, looks(cell("2026-10-16")));
    same(lastWord, words(cell("2026-10-16")));
    await clean();
  });
});

describe.each([
  ["on a page that keeps it in the middle", "#stage { height: 600px; display: flex; flex-direction: column; justify-content: center; }", false],
  [
    "in the middle of a painted box that keeps its height",
    "#stage { height: 600px; display: flex; align-items: center; background: rgb(238, 238, 238); }",
    false,
  ],
  ["in a box that scrolls sideways and is not seen itself", "#stage > * { overflow-x: auto; }", false],
  [
    "in such a box in the middle of a page",
    "#stage { height: 600px; display: flex; flex-direction: column; justify-content: center; } #stage > * { overflow-x: auto; }",
    false,
  ],
  ["in a card that grows along", "#stage > * { background: rgb(238, 238, 238); padding: 12px; }", true],
])("a month with another week %s", (_, css, isReal) => {
  it(isReal ? "changes the height for real" : "moves what is around it by transform, without a layout per frame", async () => {
    sheet.textContent += css;
    await mount();
    const parts = (): number[] => ["header", "thead", "table > tbody:not([inert])", "#below"].map((part) => $(part).getBoundingClientRect().top);
    // The first change learns how the page moves, the third goes back to what is known.
    for (const press of [next, previous, next]) {
      const before = parts();
      press();
      await Promise.resolve();
      await Promise.resolve();
      const heights = document.getAnimations().filter((each) => (each.effect as KeyframeEffect).getKeyframes().some((frame) => "height" in frame));
      expect(heights.length > 0).toBe(isReal);
      hold(0);
      parts().forEach((top, i) => expect(Math.abs(top - before[i]!), `first ${i}`).toBeLessThan(0.6));
      hold(1);
      const last = parts();
      goOn();
      await until(isAtRest);
      parts().forEach((top, i) => expect(Math.abs(top - last[i]!), `last ${i}`).toBeLessThan(0.6));
      await clean();
    }
  });
});
