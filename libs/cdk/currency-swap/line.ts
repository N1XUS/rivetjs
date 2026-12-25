// One line for every pair of currencies. A new pair bends it: each day goes to its new height with the place and the speed it has,
// the oldest first, so a pair that is turned round again half way turns the line round too.
import { reducesMotion } from "../gestures/index.tsx";
import { trendPath } from "./rate.ts";

type Place = readonly [x: number, y: number];

/** How fast a day gets there, per second. No overshoot: a bounce would be a rate that never was. */
const PACE = 15;
/** The newest day starts this much later than the oldest. */
const SPREAD = 90;

interface Day {
  x: number;
  to: number;
  /** How far away it was, and its speed plus `PACE` times that. */
  far: number;
  push: number;
  start: number;
}

export interface TrendLine {
  /** Bends the line to these places. */
  to(places: readonly Place[]): void;
  /** Ends a bend at its last picture. */
  stop(): void;
}

/** Height and speed of a day. */
function at(day: Day, now: number): [y: number, speed: number] {
  const t = Math.max(0, now - day.start) / 1000;
  const left = Math.exp(-PACE * t);
  const far = day.far + day.push * t;
  return [day.to + far * left, (day.push - PACE * far) * left];
}

/** The value of a list at any place of the line, straight between two days. */
function between(xs: readonly number[], values: readonly number[], x: number): number {
  const next = xs.findIndex((other) => other >= x);
  // Before the first day, or after the last one.
  if (next <= 0) return values.at(next)!;
  const share = (x - xs[next - 1]!) / (xs[next]! - xs[next - 1]!);
  return values[next - 1]! + (values[next]! - values[next - 1]!) * share;
}

/** `path` and `end` as the server wrote them. */
export function trendLine(path: SVGPathElement, end: SVGCircleElement | null): TrendLine {
  let days = [...(path.getAttribute("d") ?? "").matchAll(/[ML]\s*([-\d.]+)[ ,]([-\d.]+)/g)].map(([, x, y]): Day => ({
    x: Number(x),
    to: Number(y),
    far: 0,
    push: 0,
    start: 0,
  }));
  let goal: readonly Place[] = days.map(({ x, to }) => [x, to]);
  let frame = 0;
  const show = (places: readonly Place[]): void => {
    path.setAttribute("d", trendPath(places));
    const last = places.at(-1);
    end?.setAttribute("cx", String(last?.[0] ?? 0));
    end?.setAttribute("cy", String(last?.[1] ?? 0));
  };
  const rest = (): void => {
    cancelAnimationFrame(frame);
    frame = 0;
    days = goal.map(([x, to]) => ({ x, to, far: 0, push: 0, start: 0 }));
    show(goal);
  };
  const step = (now: number): void => {
    let isMoving = false;
    const places = days.map((day): Place => {
      const [y, speed] = at(day, now);
      if (now < day.start || Math.abs(y - day.to) > 0.05 || Math.abs(speed) > 0.5) isMoving = true;
      return [day.x, Math.round(y * 100) / 100];
    });
    if (!isMoving) return rest();
    show(places);
    frame = requestAnimationFrame(step);
  };
  return {
    to(places) {
      const isFirst = !days.length || !places.length;
      goal = places;
      if (isFirst || reducesMotion()) return rest();
      const now = performance.now();
      const was = days.map((day) => at(day, now));
      const heights = was.map(([y]) => y);
      const speeds = was.map(([, speed]) => speed);
      const from = days.map(({ x }) => x);
      const into = places.map(([x]) => x);
      const goals = places.map(([, y]) => y);
      // The corners of both lines, until it rests: two pairs need not have the same number of days.
      const xs = [...new Set([...from, ...into])].sort((a, b) => a - b);
      days = xs.map((x, i) => {
        const to = between(into, goals, x);
        const far = between(from, heights, x) - to;
        const speed = between(from, speeds, x);
        // What moves already does not wait.
        const start = Math.abs(speed) > 1 ? now : now + (SPREAD * i) / xs.length;
        return { x, to, far, push: speed + PACE * far, start };
      });
      if (!frame) frame = requestAnimationFrame(step);
    },
    stop() {
      if (frame) rest();
    },
  };
}
