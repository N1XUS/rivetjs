// The camera between days, months and years (`@rivetjs/cdk/calendar/view-motion`) and the week that opens (`@rivetjs/cdk/calendar/opening`),
// both on demand, as the months are: `../calendar/month-mover.ts`.
import type { CalendarOpening, CalendarOpeningOptions } from "@rivetjs/cdk/calendar/opening";
import type { CalendarViewMotionOptions } from "@rivetjs/cdk/calendar/view-motion";
import type { CalendarLayer, CalendarViewMotion, CalendarViews } from "@rivetjs/cdk/calendar/views";
import type { AnyCalendarState } from "@rivetjs/cdk/state/calendar";

import { onDemand } from "../calendar/month-mover.ts";

const camera = onDemand(() => import("@rivetjs/cdk/calendar/view-motion").then((module) => module.attachCalendarViewMotion));
const opening = onDemand(() => import("@rivetjs/cdk/calendar/opening").then((module) => module.attachCalendarOpening));

if (typeof document !== "undefined") {
  const isThere = (selector: string): boolean => document.querySelector(`[data-calendar-motion] ${selector}`) !== null;
  await Promise.all([isThere("[data-calendar-layer]") && camera.wake(), isThere("[data-calendar-handle]") && opening.wake()]);
}

/** So long a picture waits for the motion, in ms: a quick tap is over before the module is there. */
const PATIENCE = 250;
/**
 * Keeps what was seen while another view is in the page already. Gives it back. What comes is only transparent, not hidden: the focus goes
 * into it right away, and the browser puts none on hidden things.
 */
function holdPicture(state: AnyCalendarState, shown: CalendarLayer): () => void {
  const root = document.querySelector(`[data-rv-calendar="${state.id}"]`);
  const all = [...(root?.querySelectorAll<HTMLElement>("[role=grid], [data-calendar-layer]") ?? [])].map((element) => {
    const { visibility, opacity, transition, pointerEvents } = element.style;
    const isLayer = element.dataset.calendarLayer !== undefined;
    const isShown = (element.dataset.calendarLayer ?? "days") === shown;
    if (isLayer && isShown) element.setAttribute("data-moving", "");
    Object.assign(element.style, { opacity: isShown ? "1" : "0", transition: "none", ...(isShown ? { visibility: "visible" } : { pointerEvents: "none" }) });
    return { element, own: { visibility, opacity, transition, pointerEvents } };
  });
  return () => {
    for (const { element, own } of all) {
      element.removeAttribute("data-moving");
      Object.assign(element.style, own);
    }
  };
}
/** The motion of the views until it is there: the first change waits for it. */
function awaitedMotion(state: AnyCalendarState, options: CalendarViewMotionOptions): CalendarViewMotion {
  let own: CalendarViewMotion | undefined;
  let isGone = false;
  let held: { from: CalendarLayer; to: CalendarLayer; release: () => void; timer: ReturnType<typeof setTimeout> } | undefined;
  const goOn = (): void => {
    if (!held) return;
    const { from, to, release, timer } = held;
    held = undefined;
    clearTimeout(timer);
    release();
    if (from !== to) own?.change(from, to);
  };
  const start = (): void => {
    if (isGone || !camera.it) return;
    own ??= camera.it(state, options);
    goOn();
  };
  if (camera.it) start();
  else if (!options.isDisabled) void camera.ask().then(start);
  return {
    change(from, to) {
      if (camera.it) start();
      if (own) return own.change(from, to);
      if (held) return void (held.to = to);
      if (options.isDisabled || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      held = { from, to, release: holdPicture(state, from), timer: setTimeout(goOn, PATIENCE) };
    },
    turn: (view, side, change) => (own ? own.turn(view, side, change) : change()),
    get isMoving() {
      return own?.isMoving ?? held !== undefined;
    },
    destroy() {
      isGone = true;
      if (held) clearTimeout(held.timer);
      held?.release();
      own?.destroy();
    },
  };
}

/** Layers of each calendar that is here. The last one that goes takes the motion with it. */
const users = new WeakMap<CalendarViews, { count: number; destroy(): void }>();

/** Moves the views of a calendar for as long as one of its layers is there. */
export function moveViews(state: AnyCalendarState, views: CalendarViews, options: CalendarViewMotionOptions): () => void {
  let use = users.get(views);
  if (!use) {
    const motion = awaitedMotion(state, options);
    views.motion = motion;
    use = {
      count: 0,
      destroy() {
        motion.destroy();
        views.motion = undefined;
        users.delete(views);
      },
    };
    users.set(views, use);
  }
  const own = use;
  own.count++;
  return () => {
    if (!--own.count) own.destroy();
  };
}

/** The handle of a week that opens. A finger that is down while the module comes is taken over. */
export function moveOpening(state: AnyCalendarState, handle: HTMLElement, options: CalendarOpeningOptions): Pick<CalendarOpening, "change" | "destroy"> {
  let own: CalendarOpening | undefined;
  let isGone = false;
  let press: PointerEvent | undefined;
  const down = (event: PointerEvent): void => {
    press = event;
  };
  const up = (): void => {
    press = undefined;
  };
  const listen = (change: "addEventListener" | "removeEventListener"): void => {
    handle[change]("pointerdown", down as EventListener);
    for (const type of ["pointerup", "pointercancel"]) document[change](type, up, true);
  };
  const start = (): void => {
    if (isGone || !opening.it) return;
    own = opening.it(state, handle, options);
    listen("removeEventListener");
    if (press) own.press(press);
  };
  if (opening.it) start();
  else {
    listen("addEventListener");
    if (!options.isDisabled) void opening.ask().then(start);
  }
  return {
    change: () => own?.change(),
    destroy() {
      isGone = true;
      if (!own) listen("removeEventListener");
      own?.destroy();
    },
  };
}
