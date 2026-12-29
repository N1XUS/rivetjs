// Ported from HeroUI v3.2.6 packages/react/src/components/calendar-year-picker/calendar-year-picker.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createContext, untrack, useContext } from "@rivetjs/reactivity";

/** What the list of years shares with its years. */
export interface YearGridContextValue {
  /** All years, from the first to the last. Reads. */
  years: () => number[];
  /** Whether the list is open. Reads. */
  isOpen: () => boolean;
  /** The year the calendar is in. Reads. */
  focusedYear: () => number;
  /** The year the keys are on, which is the one that Tab goes to. Reads. */
  activeYear: () => number;
  /** Writes a year the way the locale does. Reads. */
  format: (year: number) => string;
  /** Takes the calendar to a year and closes the list. */
  select: (year: number) => void;
  /** Puts the keys on a year. */
  activate: (year: number) => void;
}

/** Connects the list of years with its years. */
export const YearGridContext = createContext<YearGridContextValue | null>(null);

/** Gives a year what the list around it knows, and says so when there is none. */
export function useYearGrid(): YearGridContextValue {
  const context = useContext(YearGridContext);
  if (!context)
    throw new Error("CalendarYearPicker components must be used within <CalendarYearPicker.Grid>.");
  return context;
}

/** What a function child of a year can read and do. */
export interface CalendarYearPickerCellRenderProps {
  /** The year itself, as a number. */
  year: number;
  /** The year in the words of the locale. Reads. */
  formattedYear: string;
  /** Whether the calendar is in this year. Reads. */
  isSelected: boolean;
  /** Whether it is the year of today. */
  isCurrentYear: boolean;
  /** Whether the list of years is open. Reads. */
  isOpen: boolean;
  /** Takes the calendar to this year and closes the list. */
  selectYear: () => void;
}

/** What a function child gets for a year. Getters: the child reads them where it draws, and follows what changes. */
export const yearValues = (
  grid: YearGridContextValue,
  year: () => number,
): CalendarYearPickerCellRenderProps => {
  const values: CalendarYearPickerCellRenderProps = {
    get year() {
      return year();
    },
    get formattedYear() {
      return grid.format(year());
    },
    get isSelected() {
      return year() === grid.focusedYear();
    },
    get isCurrentYear() {
      // Asked anew each time, so that it is right after New Year's Eve too.
      return year() === new Date().getFullYear();
    },
    get isOpen() {
      return grid.isOpen();
    },
    selectYear: () => grid.select(untrack(year)),
  };
  return values;
};
