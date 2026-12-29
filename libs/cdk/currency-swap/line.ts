import { reducesMotion } from "../gestures/index.tsx";
import { trendPath } from "./rate.ts";

/** A corner of the line, in the box of its drawing. */
type Place = readonly [x: number, y: number];

/** How fast a day gets there, per second. No overshoot: a bounce would be a rate that never was. */
const PACE = 15;
/** The newest day starts this much later than the oldest. */
const SPREAD = 90;

/** One day on its way to its new height. */
interface Day {
  /** Place of the day from left to right, which never changes. */
  x: number;
  /** The height the day goes to. */
  target: number;
  /** How far away from there it was at the start. */
  distance: number;
  /** Its speed at the start, plus `PACE` times the distance. */
  push: number;
  /** When it sets off, on the clock of the page. */
  startsAt: number;
}

/** Bends one line from pair to pair, see `trendLine`. */
export interface TrendLine {
  /** Bends the line to these places. */
  to(places: readonly Place[]): void;
  /** Ends a bend at its last picture. */
  stop(): void;
}

/**
 * One line for every pair of currencies. A new pair bends it: each day goes to its new height with the place and the speed it has,
 * the oldest first. A pair that is turned round again half way turns the line round too. `path` and `end` are read as the server
 * wrote them.
 */
export function trendLine(path: SVGPathElement, end: SVGCircleElement | null): TrendLine {
  let goal = readPlaces(path);
  let days = goal.map(restingDay);
  let frame = 0;

  /** Draws the line through these places, with the dot on its end. */
  const draw = (places: readonly Place[]): void => {
    path.setAttribute("d", trendPath(places));
    const [x, y] = places.at(-1) ?? [0, 0];
    end?.setAttribute("cx", String(x));
    end?.setAttribute("cy", String(y));
  };

  /** Ends the bend: only the corners of the new line are left. */
  const rest = (): void => {
    cancelAnimationFrame(frame);
    frame = 0;
    days = goal.map(restingDay);
    draw(goal);
  };

  /** Draws one frame, and asks for the next as long as a day moves. */
  const step = (now: number): void => {
    let isMoving = false;
    const places = days.map((day): Place => {
      const [y, speed] = heightAt(day, now);
      if (now < day.startsAt || Math.abs(y - day.target) > 0.05 || Math.abs(speed) > 0.5) isMoving = true;
      return [day.x, Math.round(y * 100) / 100];
    });
    if (!isMoving) return rest();
    draw(places);
    frame = requestAnimationFrame(step);
  };

  const line: TrendLine = {
    to(places) {
      const canBend = days.length > 0 && places.length > 0 && !reducesMotion();
      goal = places;
      if (!canBend) return rest();
      days = bendFrom(days, places);
      if (!frame) frame = requestAnimationFrame(step);
    },
    stop() {
      if (frame) rest();
    },
  };
  return line;
}

/** Reads the corners of a line from its path. */
const readPlaces = (path: SVGPathElement): readonly Place[] =>
  [...(path.getAttribute("d") ?? "").matchAll(/[ML]\s*([-\d.]+)[ ,]([-\d.]+)/g)].map(([, x, y]): Place => [
    Number(x),
    Number(y),
  ]);

/** A day that is where it belongs. */
const restingDay = ([x, target]: Place): Day => ({ x, target, distance: 0, push: 0, startsAt: 0 });

/**
 * Sends every day from where it is to the new line. Until it rests the line has the corners of both, because two pairs need not
 * have the same number of days.
 */
function bendFrom(days: readonly Day[], places: readonly Place[]): Day[] {
  const now = performance.now();
  const seen = days.map((day) => heightAt(day, now));
  const heights = seen.map(([height]) => height);
  const speeds = seen.map(([, speed]) => speed);
  const oldXs = days.map(({ x }) => x);
  const newXs = places.map(([x]) => x);
  const targets = places.map(([, y]) => y);

  const xs = [...new Set([...oldXs, ...newXs])].sort((a, b) => a - b);
  return xs.map((x, i) => {
    const target = valueAt(newXs, targets, x);
    const distance = valueAt(oldXs, heights, x) - target;
    const speed = valueAt(oldXs, speeds, x);
    // What moves already does not wait.
    const startsAt = Math.abs(speed) > 1 ? now : now + (SPREAD * i) / xs.length;
    return { x, target, distance, push: speed + PACE * distance, startsAt };
  });
}

/** Height and speed of a day at a moment, on a critically damped spring. */
function heightAt(day: Day, now: number): [height: number, speed: number] {
  const seconds = Math.max(0, now - day.startsAt) / 1000;
  const share = Math.exp(-PACE * seconds);
  const distance = day.distance + day.push * seconds;
  return [day.target + distance * share, (day.push - PACE * distance) * share];
}

/** The value of a list at any place of the line, straight between two days. */
function valueAt(xs: readonly number[], values: readonly number[], x: number): number {
  const next = xs.findIndex((other) => other >= x);
  // Before the first day, or after the last one.
  if (next <= 0) return values.at(next)!;
  const share = (x - xs[next - 1]!) / (xs[next]! - xs[next - 1]!);
  return values[next - 1]! + (values[next]! - values[next - 1]!) * share;
}
