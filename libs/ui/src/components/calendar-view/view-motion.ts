import type { CalendarViewMotionOptions } from "@rivetjs/cdk/calendar/view-motion";
import type { CalendarLayer, CalendarViewMotion, CalendarViews } from "@rivetjs/cdk/calendar/views";
import type { AnyCalendarState } from "@rivetjs/cdk/state/calendar";
import { onCleanup, untrack } from "@rivetjs/reactivity";

import { holdPicture } from "./held-picture.ts";
import { camera } from "./motion-modules.ts";

/** So long a picture waits for the motion, in ms: a quick tap is over before the module is there. */
const PATIENCE = 250;

/** The parts of a calendar whose views move. */
interface MovingCalendar {
  /** What the calendar shows. It gets the motion, for the cdk to tell it about changes. */
  views: CalendarViews;
  /** Whether the calendar moves, as its `isAnimated` says. */
  isAnimated: () => boolean;
}

/** The motion of one calendar, shared by all layers that lie over its days. */
interface SharedMotion {
  /** How many layers are in the page. */
  layers: number;
  /** Ends the motion and takes it away from the calendar. */
  destroy: () => void;
}

const motions = new WeakMap<CalendarViews, SharedMotion>();

/**
 * Lets the views of a calendar go into each other for as long as the part that calls it is in the page. The last part that goes
 * takes the motion with it. Does nothing on the server.
 */
export function useViewMotion(state: AnyCalendarState, { views, isAnimated }: MovingCalendar): void {
  if (typeof document === "undefined") return;
  const shared = motions.get(views) ?? startMotion(state, views, isAnimated);
  shared.layers++;
  onCleanup(() => {
    if (!--shared.layers) shared.destroy();
  });
}

/** Gives a calendar its motion, for the first of its layers. */
function startMotion(state: AnyCalendarState, views: CalendarViews, isAnimated: () => boolean): SharedMotion {
  const motion = awaitedMotion(state, {
    get isDisabled() {
      return !untrack(isAnimated);
    },
  });
  views.motion = motion;
  const shared: SharedMotion = {
    layers: 0,
    destroy() {
      motion.destroy();
      views.motion = undefined;
      motions.delete(views);
    },
  };
  motions.set(views, shared);
  return shared;
}

/** A change of view that waits for the module. */
interface HeldChange {
  /** The view that is still in the picture. */
  from: CalendarLayer;
  /** The view that the page shows already. */
  to: CalendarLayer;
  /** Gives the page its own look back. */
  release: () => void;
  /** Ends the waiting when the module takes too long. */
  timer: ReturnType<typeof setTimeout>;
}

/** Stands in for the camera while its module is on its way: the first change waits a moment for it, and then moves. */
function awaitedMotion(state: AnyCalendarState, options: CalendarViewMotionOptions): CalendarViewMotion {
  let motion: CalendarViewMotion | undefined;
  let held: HeldChange | undefined;
  let isGone = false;

  /** Lets go of the picture. The camera takes over from there, and without one the new view is simply there. */
  const goOn = (): void => {
    if (!held) return;
    const { from, to, release, timer } = held;
    held = undefined;
    clearTimeout(timer);
    release();
    if (from !== to) motion?.change(from, to);
  };
  /** Attaches the camera as soon as its module is there. */
  const start = (): void => {
    if (isGone || !camera.loaded) return;
    motion ??= camera.loaded(state, options);
    goOn();
  };

  if (camera.loaded) start();
  else if (!options.isDisabled) void camera.ask().then(start);
  const standIn: CalendarViewMotion = {
    change(from, to) {
      if (camera.loaded) start();
      if (motion) motion.change(from, to);
      else if (held) held.to = to;
      else if (!options.isDisabled && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        held = { from, to, release: holdPicture(state, from), timer: setTimeout(goOn, PATIENCE) };
      }
    },
    turn: (view, side, change) => (motion ? motion.turn(view, side, change) : change()),
    get isMoving() {
      return motion?.isMoving ?? held !== undefined;
    },
    destroy() {
      isGone = true;
      clearTimeout(held?.timer);
      held?.release();
      motion?.destroy();
    },
  };
  return standIn;
}
