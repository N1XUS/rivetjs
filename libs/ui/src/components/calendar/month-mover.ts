// `motion` of a cdk calendar whose module comes on demand: until it is there the calendar works and stands still.
//
// It is asked for at the first pointer or key event in a calendar, not with the component's code: a built page runs that code when it is
// idle, and a page nobody touches would pay for it, as would a panel for its opening. A mouse is over the calendar long before it presses, a
// finger is down while the module comes.
import type { AttachCalendarMotion, CalendarMotion, CalendarMotionOptions, MovingGrid } from "@rivetjs/cdk/calendar/motion";

type Attach = (state: Parameters<AttachCalendarMotion>[0], options: CalendarMotionOptions) => CalendarMotion;

/** `click`: a screen reader may send nothing else. */
const INPUTS = ["pointerover", "pointerdown", "keydown", "click"] as const;
let input: Promise<void> | undefined;
/** Somebody is at a calendar: from now on. */
const firstInput = (): Promise<void> =>
  (input ??= new Promise((resolve) => {
    const look = ({ target }: Event): void => {
      if (!(target instanceof Element && target.closest("[data-calendar-motion]"))) return;
      for (const type of INPUTS) document.removeEventListener(type, look, true);
      resolve();
    };
    for (const type of INPUTS) document.addEventListener(type, look, { capture: true, passive: true });
  }));

/** A module that is asked for by the first input. */
export interface OnDemand<T> {
  /** For a page that has such a calendar in its markup. A press that was there before this code waits for the module, and moves. */
  wake(): Promise<unknown> | undefined;
  /** There, without a promise around it. */
  readonly it: T | undefined;
  /** `undefined`: it does not arrive (offline, a deploy in between). The calendar works and stands still. */
  ask(): Promise<T | undefined>;
}
export function onDemand<T>(load: () => Promise<T>): OnDemand<T> {
  let it: T | undefined;
  const ready = (): Promise<T | undefined> =>
    load().then(
      (loaded) => (it = loaded),
      () => undefined,
    );
  const ask = (): Promise<T | undefined> => firstInput().then(ready);
  return {
    wake() {
      // Not `navigator.userActivation`: a page that runs a script for a test counts as active there.
      const events = performance.eventCounts;
      if (events?.get("pointerdown") || events?.get("keydown")) return ready();
      void ask();
      return undefined;
    },
    get it() {
      return it;
    },
    ask,
  };
}

/** `load` gives the function of the module that moves the months. */
export function monthMover(load: () => Promise<Attach>): { wake: OnDemand<Attach>["wake"]; move(options: CalendarMotionOptions): AttachCalendarMotion } {
  const module = onDemand(load);
  const move =
    (options: CalendarMotionOptions): AttachCalendarMotion =>
    (state) => {
      if (module.it) return module.it(state, options);
      const grids: { source: MovingGrid; key?: string; ask?: ReturnType<CalendarMotion["grid"]> }[] = [];
      let motion: CalendarMotion | undefined;
      let isGone = false;
      let isStill = false;
      let isAsked = false;
      // Switched off: not loaded, until it is switched on and a month changes.
      const start = (): void => {
        if (isAsked || options.isDisabled) return;
        isAsked = true;
        void module.ask().then((attach) => {
          if (isGone || !attach) return;
          motion = attach(state, options);
          if (isStill) motion.still(true);
          for (const grid of grids) {
            grid.ask = motion.grid(grid.source);
            // The rows that are there.
            if (grid.key !== undefined) grid.ask(grid.key);
          }
        });
      };
      start();
      return {
        grid(source) {
          const grid: (typeof grids)[number] = { source, ...(motion ? { ask: motion.grid(source) } : {}) };
          grids.push(grid);
          return (key) => {
            grid.key = key;
            start();
            return grid.ask?.(key);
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
    };
  return { wake: module.wake, move };
}
