import { reducesMotion } from "../gestures/index.tsx";

/** Pixels a second at full speed. */
const SPEED = 34;
/** How long the dots keep their speed, in seconds. */
const STEADY = 4.5;
/** How long they take to stop after that, in seconds. */
const STOP = 1.8;
/** Distance of the dots, in pixels. */
const GAP = 16;

/** The drift of the dots. It is a browser animation that slows down and ends: no script runs for it. */
interface Drift {
  /** Starts again from where the dots are, at the speed they have at first. */
  start(dots: readonly SVGPathElement[]): void;
  /** Takes the animation away, wherever the dots are. */
  stop(): void;
}

/** The way of the dots from an offset on: steady, then slower and slower. */
const wayFrom = (start: number): Keyframe[] => {
  const steady = SPEED * STEADY;
  // It comes to rest where it began: the picture at rest is the one of the server.
  const end = Math.ceil((steady + (SPEED * STOP) / 2 - start) / GAP) * GAP;
  return [
    { strokeDashoffset: String(start), easing: "linear" },
    {
      strokeDashoffset: String(start - steady),
      offset: STEADY / (STEADY + STOP),
      easing: "cubic-bezier(.33, .67, .67, 1)",
    },
    { strokeDashoffset: String(-end) },
  ];
};

/** Lets the dots drift in the streams of one picture. */
export function createDrift(): Drift {
  let drifts: Animation[] = [];
  let startedAt = 0;
  /** Takes the animations away, wherever they are. */
  const stop = (): void => {
    for (const animation of drifts) animation.cancel();
  };
  return {
    stop,
    start(dots) {
      const now = performance.now();
      // Still at full speed for a while.
      if (now - startedAt < (STEADY - 2) * 1000 || reducesMotion()) return;
      const [first] = dots;
      if (!first?.animate) return;
      const offset = parseFloat(getComputedStyle(first).strokeDashoffset) || 0;
      startedAt = now;
      const way = wayFrom(offset % GAP);
      stop();
      drifts = dots.map((path) => path.animate(way, { duration: (STEADY + STOP) * 1000 }));
    },
  } satisfies Drift;
}
