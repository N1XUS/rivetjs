/** Why the clock stands still. */
export type ClockHold = "pointer" | "focus" | "hidden";

/** The time to change one's mind, and the ring that shows it. */
export interface UndoClock {
  /** Sets the time, and the ring to full. Does not start yet. */
  wind: (duration: number, ring: SVGGeometryElement | null) => void;
  /** Goes on, unless something holds it. */
  run: () => void;
  /** Holds the clock for a reason, or takes that reason away. It goes on when none is left. */
  hold: (why: ClockHold, isOn: boolean) => void;
  /** Ends it. The ring stays as it is while the bar fades. */
  stop: () => void;
  /** Ends it, and takes the ring back to how the page has it. */
  destroy: () => void;
}

/** Counts down and calls `onEnd`. `canRun` says whether there is still something to wait for. */
export function createClock(canRun: () => boolean, onEnd: () => void): UndoClock {
  const holds = new Set<ClockHold>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Milliseconds that are left, as of the last start. */
  let left = 0;
  /** When it was started the last time. */
  let since = 0;
  let turning: Animation | undefined;

  /** Goes on, unless something holds it. */
  const run = (): void => {
    if (!canRun() || timer !== undefined || holds.size || left === Infinity) return;
    since = performance.now();
    timer = setTimeout(onEnd, left);
    turning?.play();
  };
  /** Stands still, and remembers what is left. */
  const pause = (): void => {
    if (timer === undefined) return;
    clearTimeout(timer);
    timer = undefined;
    left = Math.max(0, left - (performance.now() - since));
    turning?.pause();
  };
  /** Ends it, whatever was left. */
  const stop = (): void => {
    clearTimeout(timer);
    timer = undefined;
    turning?.pause();
    holds.clear();
  };

  const self: UndoClock = {
    wind(duration, ring) {
      left = duration;
      if (!ring || duration === Infinity) return;
      turning?.cancel();
      turning = turnBack(ring, duration);
      turning.pause();
    },
    run,
    hold(why, isOn) {
      if (isOn) {
        holds.add(why);
        pause();
      } else if (holds.delete(why)) run();
    },
    stop,
    destroy() {
      stop();
      turning?.cancel();
    },
  };
  return self;
}

/** The line of the ring runs back with the time. A little further than its length: round ends would leave a dot. */
const turnBack = (ring: SVGGeometryElement, duration: number): Animation => {
  const length = ring.getTotalLength();
  const strokeDasharray = `${length} ${length * 1.2}`;
  const frames = [
    { strokeDasharray, strokeDashoffset: 0 },
    { strokeDasharray, strokeDashoffset: length * 1.1 },
  ];
  return ring.animate(frames, { duration, fill: "forwards" });
};
