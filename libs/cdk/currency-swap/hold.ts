import { reducesMotion } from "../gestures/index.tsx";
import { createHoldRing } from "./hold-ring.ts";

/** Timers come a little early or late; this much of a second does not count. */
const TIMER_SLACK = 20;

/** Whether a rate is held, a new one is on its way, or it did not come. */
export type RateHoldState = "held" | "loading" | "failed";

/** What an app passes to `attachRateHold` to get a new rate in time. */
export interface RateHoldOptions {
  /** How many seconds a rate is held. */
  seconds: number;
  /** Gets a new rate when the time is over. The count starts again when the promise is done. */
  onExpire?: () => unknown;
  /** Called every second with the seconds that are left. */
  onTick?: (left: number) => void;
  /** Reports each step. `error` comes with `"failed"` after a rejected promise. */
  onStateChange?: (state: RateHoldState, error?: unknown) => void;
}

/** Drives a held rate from code, and lets go of it. */
export interface RateHoldController {
  /** Seconds until the rate is over. */
  readonly left: number;
  /** Whether the rate is held, loading or failed. */
  readonly state: RateHoldState;
  /** Starts again from the whole time: there is a new rate. */
  restart(): void;
  /** Asks for a new rate now, also after a failure. */
  renew(): void;
  /** Stops the clock and no longer watches the page. */
  destroy(): void;
}

/**
 * Holds a rate for a while: counts down, asks for a new one, starts again. The time is the clock's, so a tab that slept knows how
 * late it is. It counts only while somebody can see it. `circle` is a ring whose line gets shorter with the time.
 */
export function attachRateHold(
  element: HTMLElement,
  options: RateHoldOptions,
  circle?: SVGGeometryElement | null,
): RateHoldController {
  const document = element.ownerDocument;
  const ring = createHoldRing(circle);
  let state: RateHoldState = "held";
  let endsAt = performance.now() + options.seconds * 1000;
  let left = options.seconds;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Counts questions: only the answer to the last one is used. */
  let turn = 0;
  let isInView = true;

  /** Tells whether somebody can see the countdown now. */
  const isSeen = (): boolean => isInView && !document.hidden;

  /** Goes to another state and tells the app. */
  const setState = (next: RateHoldState, error?: unknown): void => {
    if (state === next) return;
    state = next;
    options.onStateChange?.(next, error);
  };

  /** Stores the seconds that are left and reports them when they changed. */
  const setLeft = (seconds: number): void => {
    if (seconds === left) return;
    left = seconds;
    options.onTick?.(seconds);
  };

  /** Puts the ring where the time is. */
  const drawRing = (): void =>
    ring.show(endsAt - performance.now(), options.seconds * 1000, isSeen() && state === "held");

  /** Counts one second, and asks for a new rate after the last one. */
  const count = (): void => {
    clearTimeout(timer);
    if (state !== "held" || !isSeen()) return;
    const rest = endsAt - performance.now();
    setLeft(Math.max(0, Math.ceil((rest - TIMER_SLACK) / 1000)));
    if (rest <= TIMER_SLACK) return renew();
    if (reducesMotion()) drawRing();
    const untilNextSecond = rest - Math.floor((rest - 1) / 1000) * 1000;
    timer = setTimeout(count, untilNextSecond);
  };

  /** Starts again from the whole time. */
  const restart = (): void => {
    turn++;
    endsAt = performance.now() + options.seconds * 1000;
    setLeft(options.seconds);
    setState("held");
    update();
  };

  /** Asks the app for a new rate, unless it is doing that already. */
  function renew(): void {
    clearTimeout(timer);
    if (state === "loading") return;
    if (!options.onExpire) return restart();
    const mine = ++turn;
    setState("loading");
    drawRing();
    new Promise((resolve) => resolve(options.onExpire!())).then(
      () => {
        if (mine === turn) restart();
      },
      (error: unknown) => {
        if (mine === turn) setState("failed", error);
      },
    );
  }

  /** Catches up with the clock, for example when somebody comes back to the tab. */
  const update = (): void => {
    drawRing();
    count();
  };
  /** Notices when the countdown is scrolled in or out of the page. */
  const onView = ([entry]: IntersectionObserverEntry[]): void => {
    isInView = entry!.isIntersecting;
    update();
  };
  const observer = typeof IntersectionObserver === "function" ? new IntersectionObserver(onView) : undefined;
  observer?.observe(element);
  document.addEventListener("visibilitychange", update);
  update();

  const controller: RateHoldController = {
    get left() {
      return left;
    },
    get state() {
      return state;
    },
    restart,
    renew,
    destroy() {
      turn++;
      clearTimeout(timer);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", update);
      ring.destroy();
    },
  };
  return controller;
}
