// Days, months, years, a list of years and a week that opens (`@rivetjs/cdk/calendar/{views,view-motion,opening}`), with real key events.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { batch, computed, signal } from "@rivetjs/reactivity";
import { For, clientEffect } from "@rivetjs/runtime/dom";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { useContext } from "@rivetjs/reactivity";
import { I18nProvider } from "../i18n/i18n-provider.tsx";
import { Calendar, CalendarCell, CalendarGrid, CalendarGridBody, CalendarGridHeader, CalendarHeaderCell, CalendarStateContext } from "../calendar/index.tsx";
import type { CalendarProps } from "../calendar/index.tsx";
import { attachCalendarMotion } from "../calendar/motion.ts";
import { attachCalendarOpening, type CalendarOpening } from "../calendar/opening.ts";
import { attachCalendarViewMotion } from "../calendar/view-motion.ts";
import {
  calendarTiles,
  calendarViews,
  chooseTile,
  holdDays,
  isTileActive,
  isTileDisabled,
  isTileSelected,
  keepWeek,
  showView,
  tilesKeyDown,
  useViewPages,
  viewChanged,
  viewTitle,
  type CalendarView,
  type CalendarViews,
} from "../calendar/views.ts";
import { Button } from "../button/index.tsx";
import { focusedDate, setFocusedDate, type AnyCalendarState } from "../state/calendar.ts";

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
const grid = () => $("[role=grid]");
const layer = (name: string) => $(`[data-calendar-layer=${name}]`);
const tiles = (name: string) => $$(`[data-calendar-layer=${name}] [data-calendar-tile]`);
const title = () => $("#title").textContent;
const box = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2, width, height };
};
const seen = (element: Element) => +getComputedStyle(element).opacity;
const isMoving = () => views!.motion!.isMoving;
const rest = async () => {
  await until(() => !isMoving());
  expect($$("[data-moving]")).toEqual([]);
  // The list of years is placed by its owner.
  for (const element of $$("[role=grid], [data-calendar-layer], [data-calendar-layer] *"))
    expect(element.getAttribute("style") ?? "").not.toMatch(/transform|opacity|overflow|transition/);
};
/** Every motion stands still at this moment. */
const hold = (ms: number) => {
  for (const each of document.getAnimations()) {
    each.pause();
    each.currentTime = Math.min(ms, Number(each.effect!.getComputedTiming().endTime) - 0.01);
  }
};
/** And goes on. */
const play = () => {
  for (const each of document.getAnimations()) each.play();
};
const key = (name: string) => {
  (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
  document.activeElement?.dispatchEvent(new KeyboardEvent("keyup", { key: name, bubbles: true, cancelable: true }));
};

const CSS_TEXT = `
#stage { width: 252px; font: 14px/20px sans-serif; }
#stage header { overflow: hidden; }
#stage [data-rv-calendar] { position: relative; }
#stage header { height: 40px; }
#stage table { display: flex; flex-direction: column; border-spacing: 0; }
#stage thead, #stage tbody { display: grid; grid-template-columns: repeat(7, 1fr); }
#stage tr { display: contents; }
#stage th, #stage td { padding: 0; }
#stage th { height: 20px; line-height: 20px; overflow: hidden; }
#stage td > div { height: 36px; }
#stage .layer { position: absolute; top: 40px; left: 0; right: 0; height: 236px; overflow: auto; }
#stage .layer:not([data-open], [data-moving]) { visibility: hidden; }
#stage .tiles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
#stage .layer button { height: 40px; padding: 0; border: 0; }
#stage [data-calendar-layer=list] { grid-template-columns: repeat(3, 1fr); gap: 4px; display: grid; }
#stage [data-view] [role=grid], #stage [data-list] [role=grid] { visibility: hidden; }
`;

let views: CalendarViews | undefined;
let state: AnyCalendarState | undefined;
let opening: CalendarOpening | undefined;
let sheet: HTMLStyleElement;
const options: { isDisabled?: boolean } = {};

beforeEach(() => {
  sheet = document.head.appendChild(document.createElement("style"));
  sheet.textContent = CSS_TEXT;
});
afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
  sheet.remove();
  views = state = opening = undefined;
  delete options.isDisabled;
});

type Options = Partial<Omit<CalendarProps<never>, "selectionMode">> & { locale?: string; isWeek?: boolean };
async function mount({ locale = "en-GB", isWeek, ...props }: Options = {}) {
  const view = signal<CalendarView>("days");
  const isList = signal(false);
  const isExpanded = signal(!isWeek);
  const isHeld = signal(false);
  const duration = computed(() => (isExpanded() || isHeld() ? { months: 1 } : { weeks: 1 }));
  views = calendarViews(view, (next) => view.set(next));

  const Layer = ({ name }: { name: "months" | "years" }) => {
    const state = useContext(CalendarStateContext)!;
    const wasOpen = signal(false);
    useViewPages(state, views!);
    clientEffect(() => {
      if (view() === name) wasOpen.set(true);
      viewChanged(state, views!, $("[data-rv-calendar]"));
    });
    return (
      <div
        class="layer"
        data-calendar-layer={name}
        data-open={view() === name ? "" : undefined}
        inert={view() !== name}
        onKeyDown={(event) => tilesKeyDown(event, state, views!)}
      >
        <div class="tiles">
          <For each={() => (view() === name || wasOpen() ? calendarTiles(state, views!, name) : [])} by={(tile) => tile.index}>
            {(tile) => (
              <button
                data-calendar-tile=""
                data-selected={isTileSelected(state, name, tile().date) ? "" : undefined}
                disabled={isTileDisabled(state, name, tile().date)}
                tabIndex={isTileActive(state, views!, name, tile().date) ? 0 : -1}
                onClick={() => chooseTile(state, views!, name, tile().date)}
              >
                {tile().formatted}
              </button>
            )}
          </For>
        </div>
      </div>
    );
  };
  const Inner = () => {
    state = useContext(CalendarStateContext)!;
    const own = state;
    return (
      <>
        <header>
          <Button slot="previous">Back</Button>
          <button id="title" onClick={() => showView(own, views!, view() === "days" ? "months" : "years")}>
            {viewTitle(own, views!)}
          </button>
          <button id="list" onClick={() => toggle()}>
            Years
          </button>
          <Button slot="next">Next</Button>
        </header>
        <CalendarGrid>
          <CalendarGridHeader>{(day) => <CalendarHeaderCell>{day}</CalendarHeaderCell>}</CalendarGridHeader>
          <CalendarGridBody>{(date) => <CalendarCell date={date} />}</CalendarGridBody>
        </CalendarGrid>
        <Layer name="months" />
        <Layer name="years" />
        <div class="layer" data-calendar-layer="list" data-open={isList() ? "" : undefined} inert={!isList()}>
          {Array.from({ length: 99 }, (_, i) => 1951 + i).map((year) => (
            <button data-year={year} data-selected={focusedDate(own).year === year ? "" : undefined} onClick={() => toggle(year)}>
              {year}
            </button>
          ))}
        </div>
      </>
    );
  };
  const toggle = (year?: number): void => {
    const isOpen = isList();
    holdDays(views!);
    batch(() => {
      if (year) setFocusedDate(state!, focusedDate(state!).set({ year }));
      isList.set(!isOpen);
    });
    if (!isOpen) layer("list").scrollTop = $("[data-calendar-layer=list] [data-selected]").offsetTop - 80;
    views!.motion?.change(isOpen ? "list" : "days", isOpen ? "days" : "list");
  };
  render(() => (
    <I18nProvider locale={locale}>
      <div id="stage" dir={/^(ar|he)/.test(locale) ? "rtl" : "ltr"}>
        <Calendar
          aria-label="Date"
          defaultFocusedValue="2026-10-14"
          data-view={view() === "days" ? undefined : view()}
          data-list={isList() ? "" : undefined}
          motion={(state) => attachCalendarMotion(state, options)}
          views={views}
          {...(isWeek === undefined ? {} : { visibleDuration: duration })}
          {...(props as object)}
        >
          <Inner />
          {isWeek === undefined ? null : (
            <Button id="handle" slot={null} onPress={() => isExpanded.set(!isExpanded())}>
              Month
            </Button>
          )}
        </Calendar>
        <p id="below">below</p>
      </div>
    </I18nProvider>
  ));
  await settle();
  views.motion = attachCalendarViewMotion(state!, options);
  const open = async (is: boolean) => {
    isExpanded.set(is);
    if (!is) keepWeek(state!);
    await settle();
    opening!.change();
  };
  if (isWeek !== undefined)
    opening = attachCalendarOpening(state!, $("#handle"), {
      get isDisabled() {
        return options.isDisabled === true;
      },
      isExpanded: () => isExpanded(),
      setExpanded: (is) => isExpanded.set(is),
      hold: (is) => isHeld.set(is),
    });
  return { open, isExpanded };
}

describe("days, months, years", () => {
  it("goes out into the tile of the month and comes back out of the pressed one", async () => {
    await mount({ weeksInMonth: 6 });
    const picture = box(grid());
    $("#title").click();
    await settle();
    expect(title()).toBe("2026");
    hold(0);
    expect(box(grid())).toEqual(picture);
    expect(seen(grid())).toBe(1);
    expect(seen(layer("months"))).toBe(0);
    const from = box(tiles("months")[9]!);
    expect(from.width).toBeCloseTo(((252 - 8) / 3) * 1.9, 0);
    hold(100);
    expect(box(grid()).width).toBeLessThan(picture.width * 0.8);
    hold(4000);
    const october = box(tiles("months")[9]!);
    expect(Math.abs(box(grid()).x - october.x)).toBeLessThan(1);
    expect(Math.abs(box(grid()).y - october.y)).toBeLessThan(1);
    play();
    await rest();
    expect(document.activeElement).toBe(tiles("months")[9]);

    tiles("months")[1]!.click();
    await settle();
    // The days do not slide to February under it.
    expect($$("tbody[inert]")).toEqual([]);
    expect(title()).toMatch(/February 2026/);
    hold(0);
    const february = box(tiles("months")[1]!);
    expect(Math.abs(box(grid()).x - february.x)).toBeLessThan(1);
    expect(Math.abs(box(grid()).y - february.y)).toBeLessThan(1);
    play();
    await rest();
    expect(document.activeElement?.closest("[data-date]")?.getAttribute("data-date")).toBe("2026-02-14");
  });

  it("goes on to the years, and Escape leads back to the days as they were", async () => {
    const onFocusChange = vi.fn();
    await mount({ onFocusChange });
    $("#title").click();
    await settle();
    await rest();
    $("#title").click();
    await settle();
    expect(isMoving()).toBe(true);
    await rest();
    expect(title()).toMatch(/^2020\s?–\s?2039$/);
    expect(document.activeElement?.textContent).toBe("2026");
    key("ArrowRight");
    await settle();
    expect(document.activeElement?.textContent).toBe("2027");
    key("ArrowDown");
    await settle();
    expect(document.activeElement?.textContent).toBe("2030");
    key("PageDown");
    await settle();
    expect(document.activeElement?.textContent).toBe("2050");
    expect(isMoving()).toBe(true);
    await rest();
    key("Escape");
    await settle();
    await rest();
    expect(title()).toBe("October 2026");
    expect(onFocusChange).not.toHaveBeenCalled();
  });

  it("turns round on its way, from where the next frame would show it", async () => {
    await mount();
    let now = performance.now();
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const start = now;
    $("#title").click();
    await settle();
    hold(80 + 1000 / 60);
    const width = box(grid()).width;
    // Running again, begun at that moment of the clock.
    for (const animation of document.getAnimations()) animation.startTime = start;
    now = start + 80;
    showView(state!, views!, "days");
    await settle();
    hold(0);
    expect(Math.abs(box(grid()).width - width)).toBeLessThan(1);
    // It still has its speed.
    hold(16);
    expect(box(grid()).width).toBeLessThan(width);
    vi.restoreAllMocks();
    play();
    await rest();
  });

  it("the arrows turn the year, and stop at the last one with something to choose", async () => {
    await mount({ minValue: "2025-03-10", maxValue: "2027-05-20" } as never);
    $("#title").click();
    await settle();
    await rest();
    $("button[slot=next]").click();
    await settle();
    expect(title()).toBe("2027");
    expect($<HTMLButtonElement>("button[slot=next]").disabled).toBe(true);
    expect(tiles("months").map((tile) => (tile as HTMLButtonElement).disabled)).toEqual(Array.from({ length: 12 }, (_, i) => i > 4));
    // The one the keys are on can be chosen.
    expect(tiles("months").findIndex((tile) => tile.tabIndex === 0)).toBe(4);
    tiles("months")[4]!.click();
    await settle();
    expect(focusedDate(state!).toString()).toBe("2027-05-20");
  });

  it.each([
    ["he-IL-u-ca-hebrew", 13],
    ["en-u-ca-ethiopic", 13],
    ["ar-EG-u-nu-arab", 12],
  ])("shows the months of %s", async (locale, count) => {
    await mount({ locale });
    $("#title").click();
    await settle();
    await rest();
    expect(tiles("months")).toHaveLength(count);
    const index = tiles("months").findIndex((tile) => tile.tabIndex === 0);
    tiles("months")[index]!.focus();
    key("ArrowLeft");
    await settle();
    expect(tiles("months").findIndex((tile) => tile.tabIndex === 0)).toBe((index + (/^(ar|he)/.test(locale) ? 1 : -1) + count) % count);
  });

  it("changes at once when it is switched off, and leaves nothing behind", async () => {
    await mount();
    options.isDisabled = true;
    $("#title").click();
    await settle();
    expect(isMoving()).toBe(false);
    expect(document.getAnimations()).toEqual([]);
    await rest();
    // Switched on again while it is there.
    options.isDisabled = false;
    showView(state!, views!, "days");
    await settle();
    expect(isMoving()).toBe(true);
    options.isDisabled = true;
    showView(state!, views!, "months");
    await settle();
    expect(isMoving()).toBe(false);
    await rest();
  });
});

describe("days and a list of years, without months between", () => {
  const year = (n: number) => $(`[data-year="${n}"]`);
  it.each(["en-GB", "ar-EG"])("go into each other over the year (%s)", async (locale) => {
    await mount({ locale, weeksInMonth: 6 });
    const picture = box(grid());
    $("#list").click();
    await settle();
    hold(0);
    expect(box(grid())).toEqual(picture);
    expect(box(year(2026)).width).toBeGreaterThan(100);
    expect(seen(layer("list"))).toBe(0);
    hold(4000);
    expect(Math.abs(box(grid()).x - box(year(2026)).x)).toBeLessThan(1);
    expect(Math.abs(box(grid()).y - box(year(2026)).y)).toBeLessThan(1);
    expect(seen(layer("list"))).toBe(1);
    expect(seen(grid())).toBe(0);
    const top = layer("list").scrollTop;
    play();
    await rest();
    expect(layer("list").scrollTop).toBe(top);

    // One at the edge, half of it behind it.
    const list = box(layer("list"));
    const edge = $$("[data-year]").findLast((each) => box(each).y < list.y + list.height / 2)!;
    const place = box(edge);
    edge.click();
    await settle();
    expect($$("tbody[inert]")).toEqual([]);
    hold(0);
    expect(Math.abs(box(grid()).x - place.x)).toBeLessThan(1);
    expect(Math.abs(box(grid()).y - place.y)).toBeLessThan(1);
    expect(seen(layer("list"))).toBe(1);
    expect(Math.abs(box(edge).x - place.x)).toBeLessThan(1);
    hold(100);
    expect(box(edge).width).toBeGreaterThan(place.width * 1.2);
    play();
    await rest();
    expect(focusedDate(state!).year).toBe(Number(edge.dataset.year));
  });

  it("comes over the edge when the year was scrolled away", async () => {
    await mount({ weeksInMonth: 6 });
    $("#list").click();
    await settle();
    await rest();
    layer("list").scrollTop = 0;
    await wait(30);
    $("#list").click();
    await settle();
    hold(0);
    const list = box(layer("list"));
    expect(Math.abs(box(grid()).y - (list.y + list.height / 2))).toBeLessThan(1);
    expect(layer("list").scrollTop).toBe(0);
  });
});

describe("a week that opens", () => {
  const weeks = () => $$("tbody > tr");
  const day = (date: string) => $(`[data-date="${date}"]:not([data-outside-month])`);
  const below = () => $("#below").getBoundingClientRect().top;
  it("keeps the week, and what is below follows its edge", async () => {
    const { open } = await mount({ isWeek: true });
    expect(weeks()).toHaveLength(1);
    const place = box(day("2026-10-14"));
    const edge = below();
    await open(true);
    expect(weeks()).toHaveLength(5);
    hold(0);
    expect(Math.abs(box(day("2026-10-14")).y - place.y)).toBeLessThan(0.6);
    expect(Math.abs(below() - edge)).toBeLessThan(0.6);
    hold(4000);
    expect(below() - edge).toBeCloseTo(4 * 36, 0);
    play();
    await until(() => !opening!.isMoving);
    expect(below() - edge).toBeCloseTo(4 * 36, 0);

    await open(false);
    expect(weeks()).toHaveLength(5);
    hold(4000);
    expect(Math.abs(below() - edge)).toBeLessThan(0.6);
    play();
    await until(() => !opening!.isMoving);
    await settle();
    expect(weeks()).toHaveLength(1);
    expect(Math.abs(below() - edge)).toBeLessThan(0.6);
  });

  it("follows a finger, and goes on in its direction", async () => {
    const { isExpanded } = await mount({ isWeek: true });
    const handle = $("#handle");
    const start = box(handle).y;
    const send = (type: string, y: number) =>
      handle.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: 5,
          pointerType: "touch",
          isPrimary: true,
          button: 0,
          buttons: type === "pointerup" ? 0 : 1,
          width: 20,
          height: 20,
          pressure: 0.5,
          clientX: 40,
          clientY: y,
        }),
      );
    send("pointerdown", start);
    send("pointermove", start + 5);
    await settle();
    for (const y of [20, 45, 70]) {
      await wait(16);
      send("pointermove", start + 5 + y);
      expect(Math.abs(box(handle).y - (start + y))).toBeLessThan(1);
    }
    send("pointerup", start + 75);
    expect(isExpanded()).toBe(true);
    // A touch without a click presses 80 ms later. A pull is no press.
    await wait(200);
    expect(isExpanded()).toBe(true);
    await until(() => !opening!.isMoving);
    expect(box(handle).y - start).toBeCloseTo(4 * 36, 0);
  });

  it.each(["while it closes", "right before"])("a day chosen %s has its mark where it stands", async (when) => {
    const { open } = await mount({ isWeek: false, defaultValue: "2026-10-14" } as never);
    const marks = () => $$("[data-selected]").filter((mark) => mark.matches("[data-date], [aria-hidden] *, [aria-hidden]"));
    const choose = () => day("2026-10-16").click();
    if (when === "right before") choose();
    await settle();
    await open(false);
    if (when !== "right before") {
      await wait(30);
      // Closing may draw the days anew: from the second one on there is a day to glide from.
      day("2026-10-15").click();
      await settle();
      choose();
      await settle();
    }
    expect(opening!.isMoving).toBe(true);
    expect(marks()).toEqual([day("2026-10-16")]);
    await until(() => !opening!.isMoving);
    await settle();
    expect(marks()).toEqual([day("2026-10-16")]);
    // At rest a mark glides again.
    day("2026-10-13").click();
    await settle();
    expect(day("2026-10-13").hasAttribute("data-mark-away")).toBe(true);
    await until(() => day("2026-10-13").hasAttribute("data-selected"));
  });

  it("closes to the chosen day, else to the first week", async () => {
    const { open } = await mount({ isWeek: false, defaultValue: "2026-10-27" } as never);
    setFocusedDate(state!, focusedDate(state!).set({ day: 3 }));
    await open(false);
    await until(() => !opening!.isMoving);
    await settle();
    expect(day("2026-10-27")).toBeTruthy();
    expect(weeks()).toHaveLength(1);
  });
});
