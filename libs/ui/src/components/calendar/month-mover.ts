import type {
  AttachCalendarMotion,
  CalendarMotion,
  CalendarMotionOptions,
  MovingGrid,
} from "@rivetjs/cdk/calendar/motion";

import { onDemand } from "./on-demand.ts";
import type { OnDemand } from "./on-demand.ts";

/** The function of a cdk module that moves the months of a calendar. */
type Attach = (state: CalendarState, options: CalendarMotionOptions) => CalendarMotion;

/** The state of a cdk calendar, as its motion gets it. */
type CalendarState = Parameters<AttachCalendarMotion>[0];

/** Moves months with a module that comes on demand. */
interface MonthMover {
  /** Asks for the module on a page that has a calendar in its markup. */
  wake: OnDemand<Attach>["wake"];
  /** Makes the `motion` of a cdk calendar. */
  move: (options: CalendarMotionOptions) => AttachCalendarMotion;
}

/** `load` gives the function of the module that moves the months. Until it is there the calendar works and stands still. */
export function monthMover(load: () => Promise<Attach>): MonthMover {
  const attach = onDemand(load);
  const mover: MonthMover = {
    wake: attach.wake,
    move: (options) => (state) =>
      attach.loaded ? attach.loaded(state, options) : awaitedMotion(state, options, attach.ask),
  };
  return mover;
}

/** A grid that was there before the module. */
interface AwaitedGrid {
  /** The grid as the calendar described it. */
  source: MovingGrid;
  /** The first date it shows, as a key. Missing until its rows were drawn. */
  key?: string;
  /** Asks the motion for the rows of a key. Missing until the module is there. */
  rowsFor?: ReturnType<CalendarMotion["grid"]>;
}

/** Stands in for a motion whose module is on its way: remembers what it is told and passes it on when the module is there. */
function awaitedMotion(
  state: CalendarState,
  options: CalendarMotionOptions,
  ask: OnDemand<Attach>["ask"],
): CalendarMotion {
  const grids: AwaitedGrid[] = [];
  let motion: CalendarMotion | undefined;
  let isAsked = false;
  let isStill = false;
  let isGone = false;

  /** Hands everything over to the module that has come. */
  const takeOver = (attach: Attach | undefined): void => {
    if (isGone || !attach) return;
    motion = attach(state, options);
    if (isStill) motion.still(true);
    for (const grid of grids) {
      grid.rowsFor = motion.grid(grid.source);
      // The rows that are there already.
      if (grid.key !== undefined) grid.rowsFor(grid.key);
    }
  };
  /** Asks for the module once. A calendar that is switched off loads nothing until it is switched on and a month changes. */
  const start = (): void => {
    if (isAsked || options.isDisabled) return;
    isAsked = true;
    void ask().then(takeOver);
  };

  start();
  const standIn: CalendarMotion = {
    grid(source) {
      const grid: AwaitedGrid = { source, rowsFor: motion?.grid(source) };
      grids.push(grid);
      return (key) => {
        grid.key = key;
        start();
        return grid.rowsFor?.(key);
      };
    },
    press: (event) => motion?.press(event) ?? true,
    retitle: (isBack) => motion?.retitle(isBack),
    end: () => motion?.end(),
    still(is) {
      isStill = is;
      motion?.still(is);
    },
    get isMoving() {
      return motion?.isMoving ?? false;
    },
    destroy() {
      isGone = true;
      motion?.destroy();
    },
  };
  return standIn;
}
