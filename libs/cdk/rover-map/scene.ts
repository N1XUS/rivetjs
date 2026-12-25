// Robots on the map of a home and its garden: what they were asked to do, the track behind them, their dock. It is drawn into
// `attachHomeMap`. A robot glides from one reported place to the next along its track, and nothing moves when no report comes.
import { reducesMotion } from "../gestures/utils.ts";
import { mixRgb, type Rgb } from "../light-tone/tone.ts";
import { css } from "../home-plan/colors.ts";
import type { HomeMapLook, HomeMapPlace } from "../home-plan/map.ts";
import type { HomePlanShape, Point } from "../home-plan/plan.ts";
import type { RoverPoint } from "./path.ts";

/** One robot, as it is known now. */
export interface RoverState {
  id: string;
  /** @default "home" */
  place?: HomeMapPlace;
  dock: Point;
  /** @default the dock */
  at?: Point | undefined;
  /** What it has driven, in the order of time. It ends at `at`. */
  track?: readonly RoverPoint[] | undefined;
  /** Rooms or zones it was asked to do. */
  order?: readonly string[] | undefined;
  isCaught?: boolean;
}

export interface RoverScene {
  /** One step. `true` while something moves. */
  step(delta: number): boolean;
  under(context: CanvasRenderingContext2D, look: HomeMapLook): void;
  over(context: CanvasRenderingContext2D, look: HomeMapLook): void;
}

/** Reports come about this often; a longer pause does not make it slower. In seconds. */
const LONGEST = 1.5;
/** It shakes this long when it gets caught. */
const SHAKE = 0.3;
/** Width of what it cleans on one way, in units of the plan. */
export const ROVER_WIDTH = 15.4;
/** Radius of its body. */
export const ROVER_SIZE = 11;
const WHITE: Rgb = [255, 255, 255];
const DARK: Rgb = [0, 0, 0];

interface Drawn {
  state: RoverState;
  way: readonly RoverPoint[];
  /** Distances of the points of `way` from its start. */
  far: number[];
  /** How much of the way is shown, and how fast that grows. */
  shown: number;
  speed: number;
  at: Point;
  turn: number;
  /** When it was heard of last, in milliseconds. Frames do not count this: at rest there are none. */
  heard: number;
  shake: number;
  picks: Map<string, number>;
}

const placeOf = ({ at, dock }: RoverState): Point => at ?? dock;
const wayOf = (state: RoverState): readonly RoverPoint[] => {
  const { track = [] } = state;
  const [x, y] = placeOf(state);
  const last = track.at(-1);
  return last && last[0] === x && last[1] === y ? track : [...track, [x, y, false]];
};
const measure = (way: readonly RoverPoint[]): number[] => {
  let sum = 0;
  return way.map(([x, y], i) => (sum += i ? Math.hypot(x - way[i - 1]![0], y - way[i - 1]![1]) : 0));
};
/** `next` goes on where `before` ended: the points of `before`, but for its last one, are its beginning. */
const goesOn = (before: readonly RoverPoint[], next: readonly RoverPoint[]): boolean =>
  before.length <= next.length + 1 && before.slice(0, -1).every(([x, y], i) => next[i]?.[0] === x && next[i]?.[1] === y);

export function createRoverScene(plan: HomePlanShape, read: () => readonly RoverState[]): RoverScene {
  const boxes = new Map([...plan.rooms, ...(plan.garden?.zones ?? [])].map(({ id, box }) => [id, box]));
  const robots = new Map<string, Drawn>();

  /** Reads the reports. */
  const hear = (): void => {
    const states = read();
    const now = performance.now();
    for (const id of robots.keys()) if (!states.some((state) => state.id === id)) robots.delete(id);
    for (const state of states) {
      const way = wayOf(state);
      const one = robots.get(state.id);
      if (!one) {
        const far = measure(way);
        const drawn: Drawn = {
          state,
          way,
          far,
          shown: far.at(-1)!,
          speed: 0,
          at: placeOf(state),
          turn: -Math.PI / 2,
          heard: performance.now(),
          shake: 0,
          picks: new Map((state.order ?? []).map((id) => [id, 1])),
        };
        const end = way.at(-2);
        if (end) drawn.turn = Math.atan2(drawn.at[1] - end[1], drawn.at[0] - end[0]);
        robots.set(state.id, drawn);
        continue;
      }
      if (state === one.state) continue;
      if (state.isCaught && !one.state.isCaught && !reducesMotion()) one.shake = SHAKE;
      const [x, y] = placeOf(state);
      const [u, v] = placeOf(one.state);
      const hasMoved = x !== u || y !== v;
      const isTracked = !!state.track?.length;
      if (hasMoved || way.length !== one.way.length) {
        if (isTracked && goesOn(one.way, way)) one.way = way;
        // Another way, or only a place: straight on from where it is.
        else {
          const from: RoverPoint = [...one.at, false];
          one.way = isTracked ? way : [from, [x, y, false]];
          one.shown = 0;
          if (isTracked) one.shown = Math.max(0, measure(way).at(-1)! - Math.hypot(x - one.at[0], y - one.at[1]));
        }
        one.far = measure(one.way);
        // As long as it took until this report, so that it drives evenly.
        one.speed = (one.far.at(-1)! - one.shown) / Math.min(LONGEST, Math.max(0.1, (now - one.heard) / 1000));
        one.heard = now;
      }
      one.state = state;
    }
  };
  /** Cuts the way where it is now. */
  const place = (one: Drawn): void => {
    const { way, far, shown } = one;
    let i = 1;
    while (i < way.length - 1 && far[i]! < shown) i++;
    if (way.length < 2) return void (one.at = [way[0]![0], way[0]![1]]);
    const [[a, b], [c, d]] = [way[i - 1]!, way[i]!];
    const long = far[i]! - far[i - 1]!;
    const share = long ? Math.min(1, Math.max(0, (shown - far[i - 1]!) / long)) : 1;
    one.at = [a + (c - a) * share, b + (d - b) * share];
  };

  return {
    step(delta) {
      hear();
      let isBusy = false;
      for (const one of robots.values()) {
        const { state, picks } = one;
        const end = one.far.at(-1)!;
        if (reducesMotion()) one.shown = end;
        if (one.shown < end) {
          const before = one.at;
          one.shown = Math.min(end, one.shown + one.speed * delta);
          place(one);
          const [dx, dy] = [one.at[0] - before[0], one.at[1] - before[1]];
          if (Math.hypot(dx, dy) > 0.01) {
            const to = Math.atan2(dy, dx) - one.turn;
            one.turn += Math.atan2(Math.sin(to), Math.cos(to)) * (1 - Math.exp(-16 * delta));
          }
          isBusy = true;
        } else place(one);
        if (one.shake > 0) {
          one.shake = Math.max(0, one.shake - delta);
          isBusy = true;
        }
        for (const id of state.order ?? []) if (!picks.has(id)) picks.set(id, 0);
        for (const [id, share] of picks) {
          const goal = Number(state.order?.includes(id) ?? false);
          const next = reducesMotion() || Math.abs(goal - share) < 0.01 ? goal : share + (goal - share) * (1 - Math.exp(-14 * delta));
          if (next !== goal) isBusy = true;
          if (!goal && next === goal) picks.delete(id);
          else picks.set(id, next);
        }
      }
      return isBusy;
    },
    under(pen, { isDark, accent, garden, home, one: pixel, share }) {
      for (const { state, way, far, shown, at, picks } of robots.values()) {
        const isHome = (state.place ?? "home") === "home";
        const seen = isHome ? 1 : Math.min(1, Math.max(0, share * 1.4 - 0.3));
        if (!seen) continue;
        for (const [id, pick] of picks) {
          const box = boxes.get(id);
          if (!box) continue;
          const [a, b, c, d] = box;
          pen.beginPath();
          if (isHome) {
            pen.globalAlpha = seen * pick * (isDark ? 0.24 : 0.13);
            pen.fillStyle = css(accent);
            pen.rect(a, b, c - a, d - b);
            pen.fill();
          } else {
            pen.globalAlpha = seen * pick;
            pen.strokeStyle = css(accent);
            pen.lineWidth = 2 * pixel;
            pen.roundRect(a, b, c - a, d - b, 10);
            pen.stroke();
          }
        }
        /* The track: wide where it works, a thin line where it only drives */
        pen.lineCap = pen.lineJoin = "round";
        pen.strokeStyle = css(isHome ? mixRgb(accent, home.floor, isDark ? 0.5 : 0.6) : mixRgb(garden.grass, garden.leaf, isDark ? 0.4 : 0.55));
        const hasTrack = !!state.track?.length;
        for (const isWide of hasTrack ? [true, false] : []) {
          pen.beginPath();
          for (let i = 1; i < way.length && far[i - 1]! < shown; i++) {
            if (!!way[i]![2] !== isWide) continue;
            pen.moveTo(way[i - 1]![0], way[i - 1]![1]);
            if (far[i]! <= shown) pen.lineTo(way[i]![0], way[i]![1]);
            else pen.lineTo(...at);
          }
          pen.globalAlpha = seen;
          pen.lineWidth = isWide ? ROVER_WIDTH : 2 * pixel;
          pen.stroke();
        }
        const [x, y] = state.dock;
        pen.globalAlpha = seen;
        pen.fillStyle = css(mixRgb(home.card, isDark ? WHITE : DARK, 0.45));
        pen.beginPath();
        pen.roundRect(x - 12, y + 9, 24, 5, 2.5);
        pen.fill();
        pen.globalAlpha = 1;
      }
    },
    over(pen, { accent, lost, onFloor, scale, share, isDark }) {
      for (const { state, at, turn, shake } of robots.values()) {
        const seen = (state.place ?? "home") === "home" ? 1 : Math.min(1, Math.max(0, share * 1.4 - 0.3));
        if (!seen) continue;
        pen.globalAlpha = seen;
        // On a small map it stays large enough to be found.
        const size = Math.max(ROVER_SIZE, 7.5 / scale);
        const [x, y] = [at[0] + Math.sin((shake / SHAKE) * Math.PI * 4) * 3, at[1]];
        const disc = (z: number, color: string, radius: number, dx = 0, dy = 0): void =>
          onFloor(
            pen,
            () => {
              pen.fillStyle = color;
              pen.beginPath();
              pen.arc(x + dx, y + dy, radius, 0, 7);
              pen.fill();
            },
            z,
          );
        const body = state.isCaught ? lost : accent;
        const high = size * 0.36;
        disc(0, `rgb(0 0 0 / ${isDark ? 0.3 : 0.15})`, size * 1.12, 3, 3);
        for (let z = 1; z < high; z += 0.8 / scale) disc(z, css(mixRgb(body, DARK, 0.32)), size);
        disc(high, css(body), size);
        disc(high, "#fff", size * 0.17, Math.cos(turn) * size * 0.6, Math.sin(turn) * size * 0.6);
      }
      pen.globalAlpha = 1;
    },
  };
}
