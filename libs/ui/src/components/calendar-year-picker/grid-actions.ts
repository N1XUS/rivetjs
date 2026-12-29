// Ported from HeroUI v3.2.6 packages/react/src/components/calendar-year-picker/calendar-year-picker.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { holdDays } from "@rivetjs/cdk/calendar/views";
import { moveFocus } from "@rivetjs/cdk/gestures";
import { batch, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import type { YearPickerContextValue } from "./year-picker-context.ts";
import type { Years } from "./years.ts";

/** Years in one row, which the arrows up and down jump over. */
const COLUMNS = 3;

/** What the actions and the opening of the list of years work on. */
export interface YearGridParts {
  /** The calendar around the list, which opens and closes it. */
  yearPicker: YearPickerContextValue;
  /** The years somebody can choose from. */
  years: Years;
  /** The year the keys are on. */
  activeYear: Signal<number>;
  /** The element of the list, `undefined` until it is in the page. */
  grid: () => HTMLElement | undefined;
}

/** What somebody can do in the list of years. */
interface YearGridActions {
  /** Takes the calendar to a year and closes the list. */
  select: (year: number) => void;
  /** Handles a key: arrows, Home and End move between the years, Escape closes. */
  keyDown: (event: KeyboardEvent) => void;
}

/** Finds the element of a year in the list. */
export const yearCellOf = (grid: HTMLElement | undefined, year: number): HTMLElement | null | undefined =>
  grid?.querySelector<HTMLElement>(`[data-year='${year}']`);

/** Creates what presses and keys do in the list of years. */
export function createGridActions({ yearPicker, years, activeYear, grid }: YearGridParts): YearGridActions {
  /** Closes the list. A focus in it goes back first: the browser drops one on something hidden. */
  const close = (): void => {
    if (grid()?.contains(document.activeElement)) moveFocus(wayBack(yearPicker.calendarRef()));
    yearPicker.setIsYearPickerOpen(false);
  };

  /** Goes to a year. The list closes first, and the days change behind it. */
  const select = (year: number): void => {
    const id = years.idOf(year);
    if (id == null) return;
    holdDays(yearPicker.views);
    batch(() => {
      close();
      years.goTo(id);
    });
  };

  /** Moves the keys to another year. `false` for other keys and at both ends: the browser does what it always does. */
  const moveTo = (key: string): boolean => {
    const list = untrack(years.list);
    const from = list.indexOf(untrack(activeYear));
    const to = from === -1 ? undefined : placeAfter(mirrored(key, grid()), from, list.length - 1);
    if (to === undefined || to === from) return false;
    activeYear.set(list[to]!);
    yearCellOf(grid(), list[to]!)?.focus();
    return true;
  };

  /** Handles a key while the list is open. */
  const keyDown = (event: KeyboardEvent): void => {
    if (!untrack(yearPicker.isOpen)) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (moveTo(event.key)) event.preventDefault();
  };

  return { select, keyDown };
}

/** Where the focus goes when the list closes: to the button that opened it, else to the day of the calendar. */
const wayBack = (calendar: HTMLElement | undefined): HTMLElement | null | undefined =>
  calendar?.querySelector<HTMLElement>("[data-slot='calendar-year-picker-trigger']") ??
  calendar?.querySelector<HTMLElement>("[data-date][tabindex='0']:not([data-outside-month])");

/** The arrow that means the same from left to right: a list from right to left has its next year on the left. */
const mirrored = (key: string, grid: HTMLElement | undefined): string => {
  if (key !== "ArrowLeft" && key !== "ArrowRight") return key;
  if (!grid || getComputedStyle(grid).direction !== "rtl") return key;
  return key === "ArrowLeft" ? "ArrowRight" : "ArrowLeft";
};

/** The place a key leads to from the place `from`, `undefined` for a key that means nothing here. */
function placeAfter(key: string, from: number, last: number): number | undefined {
  switch (key) {
    case "ArrowRight":
      return Math.min(from + 1, last);
    case "ArrowLeft":
      return Math.max(from - 1, 0);
    case "ArrowDown":
      return Math.min(from + COLUMNS, last);
    case "ArrowUp":
      return Math.max(from - COLUMNS, 0);
    case "Home":
      return 0;
    case "End":
      return last;
    default:
      return undefined;
  }
}
