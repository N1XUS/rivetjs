// Ported from HeroUI v3.2.6 packages/react/src/components/calendar-year-picker/calendar-year-picker.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { moveFocus } from "@rivetjs/cdk/gestures";
import { focusedDate } from "@rivetjs/cdk/state/calendar";
import type { AnyCalendarState } from "@rivetjs/cdk/state/calendar";
import { untrack } from "@rivetjs/reactivity";

import { yearCellOf } from "./grid-actions.ts";
import type { YearGridParts } from "./grid-actions.ts";
import type { YearPickerContextValue } from "./year-picker-context.ts";

/**
 * Creates the effect that runs when the list of years opens or closes: it lays the list over the days, puts the year of the
 * calendar in its middle, lets the picture move and takes the focus there.
 */
export function followOpening(
  state: AnyCalendarState,
  { yearPicker, years, activeYear, grid }: YearGridParts,
): () => (() => void) | undefined {
  let wasOpen = false;

  /** Starts at the year of the calendar, or at the first one when the list does not have it. */
  const startYear = (): number | undefined => {
    const list = untrack(years.list);
    const focused = untrack(years.focused);
    return list.includes(focused) ? focused : list[0];
  };

  return () => {
    const isOpen = yearPicker.isOpen();
    const element = grid();
    if (isOpen && element) {
      // Read for the effect: another month may have more weeks, and the list is as tall as the days.
      focusedDate(state);
      coverDays(element, yearPicker);
    }
    const hasChanged = isOpen !== wasOpen;
    wasOpen = isOpen;
    if (!hasChanged) return undefined;
    const { motion } = yearPicker.views;
    if (!isOpen) {
      untrack(() => motion?.change("list", "days"));
      return undefined;
    }
    const year = startYear();
    if (year === undefined) return undefined;
    activeYear.set(year);
    const cell = yearCellOf(element, year);
    // Before anything moves: the days go into their year, wherever it stands by then.
    if (element && cell) centerIn(element, cell);
    untrack(() => motion?.change("days", "list"));
    const frame = requestAnimationFrame(() => moveFocus(cell));
    return () => cancelAnimationFrame(frame);
  };
}

/** Lays the list over the days: same place, same height. */
function coverDays(list: HTMLElement, { calendarRef, calendarGridSlot }: YearPickerContextValue): void {
  const days = calendarRef()?.querySelector<HTMLElement>(`[data-slot='${calendarGridSlot}']`);
  if (!days) return;
  list.style.top = `${days.offsetTop}px`;
  list.style.height = `${days.offsetHeight}px`;
}

/** Scrolls the list so that a year stands in its middle. */
function centerIn(list: HTMLElement, cell: HTMLElement): void {
  list.scrollTop = cell.offsetTop - (list.clientHeight - cell.offsetHeight) / 2;
}
