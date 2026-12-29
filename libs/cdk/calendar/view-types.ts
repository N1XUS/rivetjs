// What a calendar, the months and years it can show and the module that moves the picture say to each other. Types only.
import type { Signal } from "@rivetjs/reactivity";

/** `days`: the calendar itself. `months`: those of a year. `years`: twenty of them. */
export type CalendarView = "days" | "months" | "years";

/** `list`: a list of years that leads straight back to the days. */
export type CalendarLayer = CalendarView | "list";

export interface CalendarViewMotion {
  /** Another view is shown, and the page says so already. */
  change(from: CalendarLayer, to: CalendarLayer): void;
  /** Shows the next (previous) page of months or years by calling `change`. */
  turn(view: "months" | "years", side: 1 | -1, change: () => void): void;
  readonly isMoving: boolean;
  destroy(): void;
}

/** What the arrows of the calendar do while months or years are shown. */
export interface CalendarPages {
  /** Reads. */
  isDisabled(side: 1 | -1): boolean;
  turn(side: 1 | -1): void;
}

export interface CalendarViews {
  /** Reads. */
  readonly view: () => CalendarView;
  readonly setView: (view: CalendarView) => void;
  /** The date the months or years are around, when it is not the focused one. */
  readonly place: Signal<string | null>;
  /** Given by whoever draws months or years. */
  readonly pages: Signal<CalendarPages | undefined>;
  /** Moves the picture. Without it one view takes the place of the other. */
  motion?: CalendarViewMotion | undefined;
  /** The days change their month behind another view: they do not slide. */
  isChanging?: boolean;
  /** What was shown last. */
  shown?: CalendarView;
}
