// A rate that is held for a while: counts down, asks for a new one, starts again. The time is the clock's, so a tab that slept knows
// how late it is; it counts only while somebody can see it.
import { reducesMotion } from "../gestures/index.tsx";

export type RateHoldState = "held" | "loading" | "failed";

export interface RateHoldOptions {
  /** How long a rate is held. */
  seconds: number;
  /** The time is over: get a new rate. The count starts again when the promise is done. */
  onExpire?: () => unknown;
  /** Every second. */
  onTick?: (left: number) => void;
  onStateChange?: (state: RateHoldState, error?: unknown) => void;
}

export interface RateHoldController {
  readonly left: number;
  readonly state: RateHoldState;
  /** Starts again from the whole time: there is a new rate. */
  restart(): void;
  /** Asks for a new rate now, also after a failure. */
  renew(): void;
  destroy(): void;
}

/** `ring`: a circle whose line gets shorter with the time. */
export function attachRateHold(element: HTMLElement, options: RateHoldOptions, ring?: SVGGeometryElement | null): RateHoldController {
  const document = element.ownerDocument;
  let state: RateHoldState = "held";
  let end = performance.now() + options.seconds * 1000;
  let left = options.seconds;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let run = 0;
  let isSeen = true;
  let turn: Animation | undefined;

  const setState = (next: RateHoldState, error?: unknown): void => {
    if (state === next) return;
    state = next;
    options.onStateChange?.(next, error);
  };
  const isAwake = (): boolean => isSeen && !document.hidden;
  const draw = (): void => {
    if (!ring || typeof ring.animate !== "function") return;
    if (!turn) {
      const length = ring.getTotalLength();
      const strokeDasharray = `${length} ${length}`;
      turn = ring.animate(
        [
          { strokeDasharray, strokeDashoffset: 0 },
          { strokeDasharray, strokeDashoffset: length },
        ],
        { duration: options.seconds * 1000, fill: "forwards" },
      );
      if (reducesMotion()) turn.pause();
    }
    turn.currentTime = Math.max(0, Math.min(options.seconds * 1000, options.seconds * 1000 - (end - performance.now())));
    if (reducesMotion()) return;
    if (isAwake() && state === "held") turn.play();
    else turn.pause();
  };
  const beat = (): void => {
    clearTimeout(timer);
    if (state !== "held" || !isAwake()) return;
    const rest = end - performance.now();
    const next = Math.max(0, Math.ceil(rest / 1000 - 0.02));
    if (next !== left) options.onTick?.((left = next));
    if (rest <= 20) return renew();
    if (reducesMotion()) draw();
    timer = setTimeout(beat, rest - Math.floor((rest - 1) / 1000) * 1000);
  };
  const restart = (): void => {
    run++;
    end = performance.now() + options.seconds * 1000;
    if (left !== options.seconds) options.onTick?.((left = options.seconds));
    setState("held");
    draw();
    beat();
  };
  const renew = (): void => {
    clearTimeout(timer);
    if (state === "loading") return;
    if (!options.onExpire) return restart();
    const mine = ++run;
    setState("loading");
    draw();
    const done = (then: () => void): void => {
      if (mine === run) then();
    };
    new Promise((resolve) => resolve(options.onExpire!())).then(
      () => done(restart),
      (error: unknown) => done(() => setState("failed", error)),
    );
  };
  const wake = (): void => {
    draw();
    beat();
  };
  const view =
    typeof IntersectionObserver === "function"
      ? new IntersectionObserver(([entry]) => {
          isSeen = entry!.isIntersecting;
          wake();
        })
      : undefined;
  view?.observe(element);
  document.addEventListener("visibilitychange", wake);
  wake();
  return {
    get left() {
      return left;
    },
    get state() {
      return state;
    },
    restart,
    renew,
    destroy() {
      run++;
      clearTimeout(timer);
      view?.disconnect();
      document.removeEventListener("visibilitychange", wake);
      turn?.cancel();
    },
  };
}
