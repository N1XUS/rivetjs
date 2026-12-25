// A loader and a check that are one line. The line has one length and runs on one track: round the circle, off it along a small arc
// that touches both the circle and the short side of the check, down that side and up the long one. The loader is the line going
// round, the check is where it stops. Units are those of a 24 px icon; the check is lucide's.
import { animateAfter, reducesMotion } from "../gestures/index.tsx";

/** Lucide's `Check`, from its short side: that is how a hand draws it. */
const A = [4, 12] as const;
const B = [9, 17] as const;
const C = [20, 6] as const;
const CENTER = 12;
const RADIUS = 9.6;

/** Radius of the arc that touches the circle from inside and the short side of the check at its start. */
const inner = (() => {
  const x = A[0] - CENTER;
  return (RADIUS * RADIUS - x * x) / (2 * RADIUS + Math.SQRT2 * x);
})();
const arc = [A[0] + inner * Math.SQRT1_2, A[1] - inner * Math.SQRT1_2] as const;
/** Where the line leaves the circle. */
const leaving = Math.atan2(arc[1] - CENTER, arc[0] - CENTER) + 2 * Math.PI;
const short = Math.hypot(B[0] - A[0], B[1] - A[1]);
const long = Math.hypot(C[0] - B[0], C[1] - B[1]);
const bend = (leaving - (3 * Math.PI) / 4) * inner;

const at = (radius: number, angle: number): string => `${(CENTER + radius * Math.cos(angle)).toFixed(4)} ${(CENTER + radius * Math.sin(angle)).toFixed(4)}`;
const turn = `A${RADIUS} ${RADIUS} 0 0 0 ${at(RADIUS, leaving - Math.PI)}A${RADIUS} ${RADIUS} 0 0 0 ${at(RADIUS, leaving)}`;

/**
 * The way of the line. Places on it are counted from where it leaves the circle: before that they are negative, `start` to `end` is the
 * check.
 */
export const LOADER_TRACK = {
  /** Two turns of the circle, the arc, the check. */
  path: `M${at(RADIUS, leaving)}${turn}${turn}A${inner.toFixed(4)} ${inner.toFixed(4)} 0 0 0 ${A[0]} ${A[1]}L${B[0]} ${B[1]}L${C[0]} ${C[1]}`,
  /** Once round the circle. */
  round: 2 * Math.PI * RADIUS,
  /** The line is as long as the check. */
  line: short + long,
  start: bend,
  corner: bend + short,
  end: bend + short + long,
} as const;

/** The check alone. */
export const LOADER_CHECK = `M${A[0]} ${A[1]}L${B[0]} ${B[1]}L${C[0]} ${C[1]}`;

const { round, line, start, end } = LOADER_TRACK;
const LEAD = 2 * round;
/** Longer than the track: the line is there once. */
const GAP = Math.ceil(LEAD + end + line);

const dash = (tail: number, head: number) => ({ strokeDasharray: `${Math.max(0, head - tail)} ${GAP}`, strokeDashoffset: `${-(LEAD + tail)}` });

/** Attributes of the path for markup that waits: the line lies before the point where it leaves, and the sheet turns the picture. */
export const LOADER_REST = { d: LOADER_TRACK.path, "stroke-dasharray": `${line} ${GAP}`, "stroke-dashoffset": `${-(LEAD - line)}` } as const;

export interface LoaderLine {
  /** Grows out of a point and goes round, counter-clockwise. A line that is there goes on from its place. */
  spin(delay?: number): void;
  /** Goes on round to the way off, along it, and stops as the check. Returns the milliseconds until it leaves the circle. */
  land(): number;
  /** The end catches up with the head. */
  leave(): void;
  /** The check, or nothing, at once. */
  rest(isCheck: boolean): void;
  destroy(): void;
}

/** One turn, in ms. The sheet has to turn `[data-loader-line="spin"]` by -360 degrees in the same time. */
const TURN = 720;
/** Units per ms on the way round, and on the way off. */
const SPEED = round / TURN;
const OFF = SPEED * 1.25;
/** It brakes evenly over this much of the way. */
const ZONE = 31.2;
const BRAKE = (2 * ZONE) / OFF;
const FRAME = 1000 / 60;

/** Where the head is after `ms`, when it started at `from`. */
const headAt = (from: number, ms: number): number => {
  const free = Math.max(0, end - ZONE - from) / OFF;
  if (ms <= free) return from + OFF * ms;
  const left = Math.max(0, 1 - (ms - free) / BRAKE);
  return end - ZONE * left * left;
};

/**
 * `svg` has a 24 x 24 view box and one path. While it waits, the sheet turns it (`rotate`), no script runs. When the answer comes, the
 * line is taken over at the angle it has.
 */
export function attachLoaderLine(svg: SVGElement): LoaderLine {
  const path = svg.querySelector("path")!;
  let running: Animation | undefined;
  const state = (name: "" | "spin" | "move" | "check"): void => {
    if (name) svg.setAttribute("data-loader-line", name);
    else svg.removeAttribute("data-loader-line");
  };
  const lie = (tail: number, head: number): void => {
    path.setAttribute("d", LOADER_TRACK.path);
    const { strokeDasharray, strokeDashoffset } = dash(tail, head);
    path.setAttribute("stroke-dasharray", strokeDasharray);
    path.setAttribute("stroke-dashoffset", strokeDashoffset);
  };
  /** Head and tail as they are drawn now. */
  const look = (): { tail: number; head: number } | undefined => {
    const name = svg.getAttribute("data-loader-line");
    if (!name) return undefined;
    if (name === "check") return { tail: start, head: end };
    const style = getComputedStyle(path);
    const turned = name === "spin" ? (-parseFloat(getComputedStyle(svg).rotate) || 0) / 360 : 0;
    const tail = -parseFloat(style.strokeDashoffset) - LEAD + (((turned % 1) + 1) % 1) * round;
    return { tail, head: tail + (parseFloat(style.strokeDasharray) || 0) };
  };
  const stop = (): void => {
    running?.cancel();
    running = undefined;
    svg.style.animationDelay = "";
  };
  const moves = (): boolean => typeof path.animate === "function" && !reducesMotion();
  const play = (frames: [tail: number, head: number][], then: () => void): void => {
    const own = (running = path.animate(
      frames.map(([tail, head]) => dash(tail, head)),
      { duration: (frames.length - 1) * FRAME },
    ));
    own.onfinish = () => {
      if (running !== own) return;
      running = undefined;
      then();
    };
  };
  const rest = (isCheck: boolean): void => {
    stop();
    state(isCheck ? "check" : "");
    if (!isCheck) return;
    path.setAttribute("d", LOADER_CHECK);
    path.removeAttribute("stroke-dasharray");
    path.removeAttribute("stroke-dashoffset");
  };

  return {
    rest,
    spin(delay = 0) {
      const seen = look();
      stop();
      state("spin");
      lie(-line, 0);
      if (!moves()) return;
      const length = seen ? Math.min(line, seen.head - seen.tail) : 0;
      const wait = seen ? 0 : delay;
      // A new line starts low on the left, so that it is seen going up.
      const from = seen ? seen.head / round : 0.4 - wait / TURN;
      svg.style.animationDelay = `${-(((from % 1) + 1) % 1) * TURN}ms`;
      if (length >= line) return;
      // Without length it would be a dot: nothing is seen until it grows.
      const grows = wait ? { ...dash(-length, 0), visibility: "hidden" } : dash(-length, 0);
      running = animateAfter(path, wait, [grows, { ...dash(-line, 0), visibility: "visible" }], { duration: (line - length) / SPEED });
    },
    land() {
      const seen = look();
      if (!moves()) {
        rest(true);
        return 0;
      }
      let { head, tail } = seen ?? { head: -0.6 * round, tail: -0.6 * round };
      const length = head - tail;
      // At least a little of the circle is left, at most a turn.
      while (head > -2.4) head -= round;
      while (head < -2.4 - round) head += round;
      tail = head - length;
      stop();
      state("move");
      lie(start, end);
      const total = Math.max(0, end - ZONE - head) / OFF + BRAKE;
      const frames: [number, number][] = [];
      for (let ms = 0; ms < total; ms += FRAME) {
        const now = headAt(head, ms);
        frames.push([Math.max(tail, now - line), now]);
      }
      frames.push([start, end]);
      play(frames, () => rest(true));
      const brakes = Math.max(0, end - ZONE - head) / OFF;
      return end > ZONE ? -head / OFF : brakes + BRAKE * (1 - Math.sqrt(end / ZONE));
    },
    leave() {
      const seen = look();
      if (!seen) return;
      if (!moves()) return rest(false);
      const { head } = seen;
      let { tail } = seen;
      stop();
      state("move");
      lie(head, head);
      const frames: [number, number][] = [[tail, head]];
      while (head - tail > 0.05) {
        tail = Math.min(head, tail + (Math.max(31, (head - tail) * 9) * FRAME) / 1000);
        frames.push([tail, head]);
      }
      if (frames.length < 2) return rest(false);
      play(frames, () => rest(false));
    },
    destroy: stop,
  };
}
