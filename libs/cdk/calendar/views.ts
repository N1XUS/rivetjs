// Days, months, years: one calendar seen from further and further away. Here is what the two further views show and do. How the picture
// goes from one to the other is `view-motion.ts`, how it looks is the app's.
//
// Paging and arrow keys move a place of their own. The calendar (its focused date, `onFocusChange`, its days) hears only of a month somebody
// chose.
import { signal, untrack } from "@rivetjs/reactivity";
import { moveFocus } from "../gestures/focus.ts";
import {
  endOfMonth,
  endOfYear,
  isSameDay,
  isSameMonth,
  isSameYear,
  startOfMonth,
  startOfYear,
  toCalendar,
  today,
  type CalendarDate,
  type DateDuration,
  GregorianCalendar,
} from "@rivetjs/cdk/date";
import { getDateFormatter } from "../i18n/date-formatter.ts";
import { cachedIntl } from "../i18n/intl-cache.ts";
import {
  calendarValue,
  constrainValue,
  effectiveMax,
  effectiveMin,
  focusedDate,
  getCalendar,
  isCalendarDisabled,
  readDate,
  setFocused,
  setFocusedDate,
  visibleRange,
  type AnyCalendarState,
} from "../state/calendar.ts";
import { calendarHeadingProps, cellKey, focusCell, type CalendarHeadingFormatOptions } from "./behaviour.tsx";
import type { CalendarPages, CalendarView, CalendarViews } from "./view-types.ts";

export type { CalendarHeadingFormatOptions } from "./behaviour.tsx";
export type { CalendarLayer, CalendarPages, CalendarView, CalendarViewMotion, CalendarViews } from "./view-types.ts";

export type MonthFormat = "numeric" | "2-digit" | "long" | "short" | "narrow";
/** A month or a year to choose. */
export interface CalendarTile {
  /** Its place on the page. */
  index: number;
  /** A date in it: the one that is chosen with it. */
  date: CalendarDate;
  formatted: string;
  /** Said for it: month and year. */
  label: string;
}

/** Years on one page. */
const YEARS = 20;
type Side = 1 | -1;
type Far = Exclude<CalendarView, "days">;

const LEVELS: readonly CalendarView[] = ["days", "months", "years"];
const isFar = (view: CalendarView): view is Far => view !== "days";
const clampDate = (state: AnyCalendarState, date: CalendarDate): CalendarDate => constrainValue(date, effectiveMin(state), effectiveMax(state));
const eraOf = (date: CalendarDate): "short" | undefined => (date.calendar.identifier === "gregory" && date.era === "BC" ? "short" : undefined);
const formatterOf = (state: AnyCalendarState, date: CalendarDate, options: CalendarHeadingFormatOptions) =>
  getDateFormatter(state.locale, { ...options, era: options.era ?? eraOf(date), calendar: date.calendar.identifier, timeZone: state.timeZone });
/** Where a page of years starts. Years that begin anew with an emperor are counted from elsewhere. */
const pageOfYears = (date: CalendarDate): CalendarDate => {
  const year = date.calendar.identifier === "japanese" ? toCalendar(startOfYear(date), new GregorianCalendar()).year : date.year;
  return startOfYear(date).subtract({ years: ((year % YEARS) + YEARS) % YEARS });
};
/** The same page, for two dates. */
const pageKey = (view: Far, date: CalendarDate): string => cellKey(view === "months" ? startOfYear(date) : pageOfYears(date));

/** The months of the shown year, the years of the shown page. Reads. */
export function calendarTiles(state: AnyCalendarState, views: CalendarViews, view: Far, format?: CalendarHeadingFormatOptions): CalendarTile[] {
  const date = viewDate(state, views);
  const tiles: CalendarTile[] = [];
  if (view === "months") {
    const formatter = formatterOf(state, date, { month: format?.month ?? "short" });
    const spoken = formatterOf(state, date, { month: "long", year: "numeric" });
    const count = date.calendar.getMonthsInYear(date);
    for (let index = 0; index < count; index++) {
      const own = date.set({ month: index + 1 });
      const shown = (own.calendar.getFormattableMonth?.(own) ?? own).toDate(state.timeZone);
      tiles.push({ index, date: own, formatted: formatter.format(shown), label: spoken.format(shown) });
    }
    return tiles;
  }
  const start = pageOfYears(date);
  const formatter = formatterOf(state, date, { year: format?.year ?? "numeric", era: format?.era });
  for (let index = 0; index < YEARS; index++) {
    // Counted from the shown date, so that a leap month or a long month stays where it can.
    const year = start.add({ years: index });
    const own = isSameYear(year, date) ? date : date.add({ years: distance(start, index, date) });
    const formatted = formatter.format(own.toDate(state.timeZone));
    tiles.push({ index, date: own, formatted, label: formatted });
  }
  return tiles;
}
/** Years between a shown date and a place on its page. */
const distance = (start: CalendarDate, index: number, date: CalendarDate): number => {
  let at = 0;
  while (at < YEARS && !isSameYear(start.add({ years: at }), date)) at++;
  return index - at;
};

/** The date the shown months or years are around. Reads. */
export function viewDate(state: AnyCalendarState, views: CalendarViews): CalendarDate {
  const place = isFar(views.view()) ? views.place() : null;
  return place ? readDate(state, place) : focusedDate(state);
}

/** Nothing of it can be chosen. Reads. */
export function isTileDisabled(state: AnyCalendarState, view: Far, date: CalendarDate): boolean {
  if (isCalendarDisabled(state)) return true;
  const min = effectiveMin(state);
  const max = effectiveMax(state);
  const first = view === "months" ? startOfMonth(date) : startOfYear(date);
  const last = view === "months" ? endOfMonth(date) : endOfYear(date);
  return (min !== null && last.compare(min) < 0) || (max !== null && first.compare(max) > 0);
}
const isSame = (view: Far, a: CalendarDate, b: CalendarDate): boolean => (view === "months" ? isSameMonth(a, b) : isSameYear(a, b));
/** The month (year) the days are in. Reads. */
export const isTileSelected = (state: AnyCalendarState, view: Far, date: CalendarDate): boolean => isSame(view, date, focusedDate(state));
/** The month (year) of today. */
export const isTileCurrent = (state: AnyCalendarState, view: Far, date: CalendarDate): boolean =>
  isSame(view, date, toCalendar(today(state.timeZone), getCalendar(state)));
/** The one the keys are on. Reads. */
export const isTileActive = (state: AnyCalendarState, views: CalendarViews, view: Far, date: CalendarDate): boolean =>
  isSame(view, date, viewDate(state, views));

/** The words of the title: month and year, the year, the first and the last year. Reads. */
export function viewTitle(state: AnyCalendarState, views: CalendarViews, format?: CalendarHeadingFormatOptions): string {
  const view = views.view();
  if (!isFar(view)) return calendarHeadingProps({ format: format ?? "months" }, state);
  const date = viewDate(state, views);
  const formatter = formatterOf(state, date, { year: format?.year ?? "numeric", era: format?.era });
  if (view === "months") return formatter.format(date.toDate(state.timeZone));
  const start = pageOfYears(date);
  return formatter.formatRange(start.toDate(state.timeZone), start.add({ years: YEARS - 1 }).toDate(state.timeZone));
}
/** What a press on the title leads to, in the words of the locale: "month", "year". */
export const viewLabel = (state: AnyCalendarState, view: Far): string =>
  cachedIntl(Intl.DisplayNames, state.locale, { type: "dateTimeField" }).of(view === "months" ? "month" : "year")!;

/** The next (previous) page has nothing to choose. Reads. */
export function isPageDisabled(state: AnyCalendarState, views: CalendarViews, side: Side): boolean {
  if (isCalendarDisabled(state)) return true;
  const view = views.view() as Far;
  const date = viewDate(state, views);
  const start = view === "months" ? startOfYear(date) : pageOfYears(date);
  const end = view === "months" ? endOfYear(date) : endOfYear(start.add({ years: YEARS - 1 }));
  const bound = side > 0 ? effectiveMax(state) : effectiveMin(state);
  return bound !== null && (side > 0 ? end.compare(bound) >= 0 : start.compare(bound) <= 0);
}

const place = (state: AnyCalendarState, views: CalendarViews, date: CalendarDate): void => {
  untrack(() => {
    const view = views.view() as Far;
    const before = viewDate(state, views);
    const next = clampDate(state, date);
    const change = (): void => {
      views.place.set(cellKey(next));
      state.motion?.retitle(next.compare(before) < 0);
    };
    if (pageKey(view, before) === pageKey(view, next)) return void views.place.set(cellKey(next));
    if (views.motion) views.motion.turn(view, next.compare(before) < 0 ? -1 : 1, change);
    else change();
  });
};
/** An arrow of the calendar while months or years are shown. */
export function turnPage(state: AnyCalendarState, views: CalendarViews, side: Side): void {
  if (untrack(() => isPageDisabled(state, views, side))) return;
  const years = untrack(views.view) === "months" ? 1 : YEARS;
  place(state, views, untrack(() => viewDate(state, views)).add({ years: side * years }));
}

/** The days get another month behind another view: they do not slide. Call it before. */
export function holdDays(views: CalendarViews): void {
  views.isChanging = true;
  queueMicrotask(() => queueMicrotask(() => (views.isChanging = false)));
}
/** Shows another view. */
export function showView(state: AnyCalendarState, views: CalendarViews, view: CalendarView): void {
  if (view === untrack(views.view)) return;
  holdDays(views);
  views.setView(view);
}
/** A month leads to its days, a year to its months. */
export function chooseTile(state: AnyCalendarState, views: CalendarViews, view: Far, date: CalendarDate): void {
  if (untrack(() => isTileDisabled(state, view, date))) return;
  const own = untrack(() => clampDate(state, date));
  views.isChanging = true;
  if (view === "months") setFocusedDate(state, own);
  else views.place.set(cellKey(own));
  showView(state, views, view === "months" ? "days" : "months");
}

/** Before a month closes to a week: the week of the chosen day, else of today, else the first of the month that is shown. */
export function keepWeek(state: AnyCalendarState): void {
  const day = untrack(() => {
    const { days, weeks } = state.visibleDuration;
    // Closed already, where nothing moves: then it was the month of the focused day.
    const { start, end } = days || weeks ? { start: startOfMonth(focusedDate(state)), end: endOfMonth(focusedDate(state)) } : visibleRange(state);
    const value = state.mode === "range" ? null : calendarValue(state);
    const chosen = Array.isArray(value) ? value : value ? [value] : [];
    const isShown = (date: CalendarDate): boolean => date.compare(start) >= 0 && date.compare(end) <= 0;
    return [...chosen, toCalendar(today(state.timeZone), getCalendar(state)), start].find(isShown) ?? start;
  });
  if (!untrack(() => isSameDay(day, focusedDate(state)))) setFocusedDate(state, day);
}

const ATTRIBUTE = "data-calendar-tile";
/** The focus goes where the keys are: a tile, a day. */
export function focusView(state: AnyCalendarState, inside: HTMLElement, view: CalendarView): void {
  const root = inside.closest<HTMLElement>("[data-rv-calendar]");
  if (view !== "days") return moveFocus(root?.querySelector<HTMLElement>(`[data-calendar-layer=${view}] [${ATTRIBUTE}][tabindex="0"]`));
  setFocused(state, true);
  focusCell(state, root, false);
}

/** Arrows, Home, End, Page up and down, Escape on the tiles. */
export function tilesKeyDown(event: KeyboardEvent & { currentTarget: Element }, state: AnyCalendarState, views: CalendarViews): void {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
  const layer = event.currentTarget as HTMLElement;
  const view = untrack(views.view);
  if (!isFar(view)) return;
  const tiles = [...layer.querySelectorAll<HTMLElement>(`[${ATTRIBUTE}]`)];
  // As many in a row as the app shows.
  const top = tiles[0]?.offsetTop;
  const columns = tiles.findIndex((tile) => tile.offsetTop !== top);
  const row = columns < 0 ? tiles.length : columns;
  const forward = getComputedStyle(layer).direction === "rtl" ? -1 : 1;
  const date = untrack(() => viewDate(state, views));
  const index = tiles.findIndex((tile) => tile.tabIndex === 0);
  const by = (count: number): DateDuration => (view === "months" ? { months: count } : { years: count });
  const steps: Record<string, number> = {
    ArrowRight: forward,
    ArrowLeft: -forward,
    ArrowDown: row,
    ArrowUp: -row,
    Home: -index,
    End: tiles.length - 1 - index,
  };
  if (event.key === "Escape") showView(state, views, "days");
  else if (event.key === "PageDown" || event.key === "PageUp") turnPage(state, views, event.key === "PageDown" ? 1 : -1);
  else if (event.key in steps) place(state, views, date.add(by(steps[event.key]!)));
  else return;
  event.preventDefault();
  event.stopPropagation();
  if (event.key !== "Escape") queueMicrotask(() => focusView(state, layer, view));
}

/** What the root of a calendar keeps for its views (`views` of `Calendar`): `view` reads which one is shown. */
export const calendarViews = (view: () => CalendarView, setView: (view: CalendarView) => void): CalendarViews => ({
  view,
  setView,
  place: signal<string | null>(null),
  pages: signal<CalendarPages | undefined>(undefined),
});
/** For whoever draws months or years: from now on the arrows of the calendar turn their pages. */
export function useViewPages(state: AnyCalendarState, views: CalendarViews): void {
  if (untrack(views.pages)) return;
  views.pages.set({ isDisabled: (side) => isPageDisabled(state, views, side), turn: (side) => turnPage(state, views, side) });
}

/** Another view is in the page, whoever asked for it. Every layer calls it, the first one counts. */
export function viewChanged(state: AnyCalendarState, views: CalendarViews, root: HTMLElement | undefined): void {
  const view = views.view();
  const from = views.shown ?? view;
  views.shown = view;
  if (from === view || !root) return;
  untrack(() => {
    // The app went back to the days: the next time it starts with their month.
    if (view === "days" && views.place() !== null) views.place.set(null);
    views.motion?.change(from, view);
    // The words of the title are other ones, out: the later ones come from below, in: the earlier ones are back.
    queueMicrotask(() => state.motion?.retitle(LEVELS.indexOf(view) < LEVELS.indexOf(from)));
    // A tile that was pressed is hidden now, and the browser would drop the focus.
    const active = document.activeElement;
    const isOurs = views.isChanging || (active !== null && root.contains(active));
    if (isOurs) queueMicrotask(() => focusView(state, root, view));
  });
}
