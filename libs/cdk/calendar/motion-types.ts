// What a calendar and the module that moves it (`motion.ts`) say to each other. Types only: a calendar without `motion` loads nothing.
import type { AnyCalendarState } from "../state/calendar.ts";
import type { CalendarDate } from "@rivetjs/cdk/date";

/** The rows of one grid. */
export interface MovingGrid {
  /** The element the rows are in. */
  readonly body: () => HTMLElement | undefined;
  /** The first date of the grid when the calendar starts at `start`, as a key. */
  keyAt(start: CalendarDate): string;
  /** Renders the rows of another page: a page beside this one, while a finger is on the way to it. */
  build(view: AnyCalendarState, key: string): { rows: HTMLElement[]; dispose: () => void };
}

export interface CalendarMotion {
  /**
   * A grid is there. The result is called with the first date of the grid right before its rows change; rows that are there already come back
   * and are used as they are.
   */
  grid(grid: MovingGrid): (key: string) => HTMLElement[] | undefined;
  /** A press on the days. `false`: it was meant for the moving months, not for a day. */
  press(event: PointerEvent): boolean;
  /** The titles say something else although no month was changed: another view, a week that opened. `isBack`: the old words come back. */
  retitle(isBack: boolean): void;
  /** Everything is where it belongs, at once. */
  end(): void;
  /** Something else moves the weeks (`opening.ts`): what is on its way lands, and until `false` a day is chosen where it stands. */
  still(isStill: boolean): void;
  /** Days are not where they will be. */
  readonly isMoving: boolean;
  destroy(): void;
}

/** `motion` of `Calendar`: `attachCalendarMotion` from `@rivetjs/cdk/calendar/motion`, or a function that calls it with options. */
export type AttachCalendarMotion = (state: AnyCalendarState) => CalendarMotion;

/** The band of a chosen range and its two ends, on their way to other days. */
export interface CalendarBand {
  /** This is how the range looks now. Nothing moves. */
  note(bodies: readonly HTMLElement[]): void;
  /** Another range is chosen, and the days say so already. */
  change(bodies: readonly HTMLElement[], isAnimated: boolean): void;
  /** Everything is where it belongs, at once. */
  end(): void;
}
