import { animateAfter, reducesMotion } from "../gestures/index.tsx";
import { dashOf, LEAD, LOADER_CHECK, LOADER_TRACK } from "./loader-track.ts";

/** A line that goes round as a loader and ends as a check. */
export interface LoaderLine {
  /** Grows out of a point and goes round, counter-clockwise. A line that is there goes on from its place. */
  spin(delay?: number): void;
  /** Goes on round to the way off, along it, and stops as the check. Returns the milliseconds until it leaves the circle. */
  land(): number;
  /** Lets the end catch up with the head, until nothing is left. */
  leave(): void;
  /** Shows the check, or nothing, at once. */
  rest(isCheck: boolean): void;
  /** Stops the line wherever it is. */
  destroy(): void;
}

/** Where the line lies on its track. */
interface LinePlace {
  /** Its end, the last part to go. */
  tail: number;
  /** Its front, the first part to go. */
  head: number;
}

/** What the line does, written into `data-loader-line`. */
type LineState = "spin" | "move" | "check";

const { round, line, start, end } = LOADER_TRACK;

/** One turn, in ms. The sheet has to turn `[data-loader-line="spin"]` by -360 degrees in the same time. */
const TURN = 720;
/** Units per ms on the way round, and on the way off. */
const SPEED = round / TURN;
const SPEED_OFF = SPEED * 1.25;
/** It brakes evenly over this much of the way. */
const BRAKE_WAY = 31.2;
const BRAKE_TIME = (2 * BRAKE_WAY) / SPEED_OFF;
const FRAME = 1000 / 60;
/** At least this much of the circle is left before the line goes off. */
const LEFT_OF_CIRCLE = 2.4;
/** A line that was not there comes in at this place of the turn: low on the left, so that it is seen going up. */
const FIRST_SEEN = 0.4;
/** The tail catches up with a share of the line that is left per second, and never slower than this. */
const CATCH_UP = 9;
const SLOWEST_CATCH_UP = 31;

/**
 * `svg` has a 24 x 24 view box and one path. While it waits, the sheet turns it (`rotate`), no script runs. When the answer comes, the
 * line is taken over at the angle it has.
 */
export function attachLoaderLine(svg: SVGElement): LoaderLine {
  const path = svg.querySelector("path")!;
  let running: Animation | undefined;

  /** Names what the line does for the sheet; nothing hides it. */
  const setState = (state: LineState | undefined): void => {
    if (state) svg.setAttribute("data-loader-line", state);
    else svg.removeAttribute("data-loader-line");
  };

  /** Lays the line on its track, for when no animation holds it. */
  const layLine = (tail: number, head: number): void => {
    const { strokeDasharray, strokeDashoffset } = dashOf(tail, head);
    path.setAttribute("d", LOADER_TRACK.path);
    path.setAttribute("stroke-dasharray", strokeDasharray);
    path.setAttribute("stroke-dashoffset", strokeDashoffset);
  };

  /** Reads where the line is drawn now, nothing when it is hidden. */
  const readLine = (): LinePlace | undefined => {
    const state = svg.getAttribute("data-loader-line");
    if (!state) return undefined;
    if (state === "check") return { tail: start, head: end };
    const style = getComputedStyle(path);
    const turned = state === "spin" ? (-parseFloat(getComputedStyle(svg).rotate) || 0) / 360 : 0;
    const tail = -parseFloat(style.strokeDashoffset) - LEAD + shareOfTurn(turned) * round;
    return { tail, head: tail + (parseFloat(style.strokeDasharray) || 0) };
  };

  /** Ends the animation that runs, without its end being reported. */
  const stop = (): void => {
    running?.cancel();
    running = undefined;
    svg.style.animationDelay = "";
  };

  /** Tells whether the line may move at all. */
  const canMove = (): boolean => typeof path.animate === "function" && !reducesMotion();

  /** Moves the line through places, one per frame. */
  const play = (places: LinePlace[], onEnd: () => void): void => {
    const frames = places.map(({ tail, head }) => dashOf(tail, head));
    const animation = path.animate(frames, { duration: (places.length - 1) * FRAME });
    running = animation;
    animation.onfinish = () => {
      if (running !== animation) return;
      running = undefined;
      onEnd();
    };
  };

  /** Shows the check, or nothing, at once. */
  const rest = (isCheck: boolean): void => {
    stop();
    setState(isCheck ? "check" : undefined);
    if (!isCheck) return;
    path.setAttribute("d", LOADER_CHECK);
    path.removeAttribute("stroke-dasharray");
    path.removeAttribute("stroke-dashoffset");
  };

  /** Lets the line grow to its full length, while the sheet turns it. */
  const grow = (length: number, wait: number): void => {
    const small = dashOf(-length, 0);
    // Without length it would be a dot: nothing is seen until it grows.
    const first = wait ? { ...small, visibility: "hidden" } : small;
    const frames = [first, { ...dashOf(-line, 0), visibility: "visible" }];
    running = animateAfter(path, wait, frames, { duration: (line - length) / SPEED });
  };

  const loaderLine: LoaderLine = {
    rest,
    spin(delay = 0) {
      const seen = readLine();
      stop();
      setState("spin");
      layLine(-line, 0);
      if (!canMove()) return;
      const wait = seen ? 0 : delay;
      const from = seen ? seen.head / round : FIRST_SEEN - wait / TURN;
      svg.style.animationDelay = `${-shareOfTurn(from) * TURN}ms`;
      const length = seen ? Math.min(line, seen.head - seen.tail) : 0;
      if (length < line) grow(length, wait);
    },
    land() {
      const seen = readLine();
      if (!canMove()) {
        rest(true);
        return 0;
      }
      const from = beforeLeaving(seen ?? { head: -0.6 * round, tail: -0.6 * round });
      stop();
      setState("move");
      layLine(start, end);
      play(wayToCheck(from), () => rest(true));
      return timeToLeave(from.head);
    },
    leave() {
      const seen = readLine();
      if (!seen) return;
      if (!canMove()) return rest(false);
      const { head } = seen;
      stop();
      setState("move");
      layLine(head, head);
      const places = shrinkingLine(seen);
      if (places.length < 2) return rest(false);
      play(places, () => rest(false));
    },
    destroy: stop,
  };
  return loaderLine;
}

/** Counts turns from 0 to 1, whichever way and how often it went round. */
const shareOfTurn = (turns: number): number => ((turns % 1) + 1) % 1;

/** The same place on the circle, with at least a little of the way round left, at most a turn. */
function beforeLeaving({ tail, head }: LinePlace): LinePlace {
  let front = head;
  while (front > -LEFT_OF_CIRCLE) front -= round;
  while (front < -LEFT_OF_CIRCLE - round) front += round;
  return { tail: front - (head - tail), head: front };
}

/** How long the head goes at full speed before it brakes, in ms. */
const timeAtFullSpeed = (from: number): number => Math.max(0, end - BRAKE_WAY - from) / SPEED_OFF;

/** Where the head is after `ms`, when it started at `from`. */
function headAt(from: number, ms: number): number {
  const free = timeAtFullSpeed(from);
  if (ms <= free) return from + SPEED_OFF * ms;
  const left = Math.max(0, 1 - (ms - free) / BRAKE_TIME);
  return end - BRAKE_WAY * left * left;
}

/** The line on its way to the check, frame by frame. The tail waits until the line has its full length. */
function wayToCheck({ tail, head }: LinePlace): LinePlace[] {
  const total = timeAtFullSpeed(head) + BRAKE_TIME;
  const places: LinePlace[] = [];
  for (let ms = 0; ms < total; ms += FRAME) {
    const now = headAt(head, ms);
    places.push({ tail: Math.max(tail, now - line), head: now });
  }
  places.push({ tail: start, head: end });
  return places;
}

/** How long it takes until the head leaves the circle, in ms. */
function timeToLeave(head: number): number {
  const brakesBeforeLeaving = end <= BRAKE_WAY;
  if (!brakesBeforeLeaving) return -head / SPEED_OFF;
  return timeAtFullSpeed(head) + BRAKE_TIME * (1 - Math.sqrt(end / BRAKE_WAY));
}

/** The line while its tail catches up with the head, frame by frame. */
function shrinkingLine({ tail, head }: LinePlace): LinePlace[] {
  const places: LinePlace[] = [{ tail, head }];
  let last = tail;
  while (head - last > 0.05) {
    const speed = Math.max(SLOWEST_CATCH_UP, (head - last) * CATCH_UP);
    last = Math.min(head, last + (speed * FRAME) / 1000);
    places.push({ tail: last, head });
  }
  return places;
}
