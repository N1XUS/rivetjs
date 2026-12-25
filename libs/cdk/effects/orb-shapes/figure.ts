// The orb as something else than a circle. The same six strands run along an outline; a change moves every point of it on a
// spring, the lower ones a little later, so it pours over instead of switching. Eyes, mouths and the other features grow out of
// the outline and go back into it: a ring leaves as a bud on a neck that closes, a line peels off or sprouts.
import type { EffectFrame } from "../cells.ts";
import { clamp01, smooth, TAU } from "../loop.ts";
import type { OrbFigure, OrbPose } from "../orb.ts";
import { distance, type Feature, type Figure, LINE, OUTLINE, type Point, RING, rootOf } from "./outline.ts";
import { createCellLight, fillRibbons, normalsOf, type Ribbon, type RibbonStrand } from "./ribbon.ts";
import type { OrbMove } from "./shapes.ts";

/** A figure in use: what to draw and how it moves. */
export interface LiveShape extends Figure {
  isCircle: boolean;
  move?: OrbMove;
}

/** After so many seconds a change has settled. */
const SETTLED = 1.3;
/** Most samples along a drawn mouth. */
const SAMPLES = 52;
/** An eye that glows as far as the outline does would fill the whole face. */
const MARK_HALO = 0.02;
const PHASES = [1.5, -1.1, 0.9, -1.6, 1.2, -0.7];

/** What is left of the way after `t` seconds, 1 to 0, with a little overshoot. */
const wayLeft = (t: number): number => (t <= 0 ? 1 : Math.exp(-8.5 * t) * (Math.cos(10 * t) + 0.85 * Math.sin(10 * t)));
/** What a speed of 1 adds after `t` seconds: a change that is turned around halfway keeps its speed. */
const carried = (t: number): number => (Math.exp(-8.5 * t) * Math.sin(10 * t)) / 10;

/** Points on their way from one line to another. */
interface Glide {
  from: Float32Array;
  to: Float32Array;
  speed: Float32Array;
  now: Float32Array;
}
const flat = (points: readonly Point[]): Float32Array => {
  const out = new Float32Array(points.length * 2);
  points.forEach((point, i) => out.set(point, i * 2));
  return out;
};
const restAt = (points: Float32Array): Glide => ({ from: points, to: points, speed: new Float32Array(points.length), now: points.slice() });
const headFor = (glide: Glide, to: Float32Array, speed: Float32Array): void => {
  glide.from = glide.now.slice();
  glide.to = to;
  glide.speed = speed;
};
const centerOf = (points: Float32Array): Point => {
  let x = 0;
  let y = 0;
  for (let i = 0; i < points.length; i += 2) {
    x += points[i]!;
    y += points[i + 1]!;
  }
  return [(x * 2) / points.length, (y * 2) / points.length];
};
const pointAt = (points: Float32Array, i: number): Point => [points[i * 2]!, points[i * 2 + 1]!];
const wrap = (i: number): number => (i + OUTLINE * 2) % OUTLINE;

interface Mark extends Omit<Feature, "points"> {
  glide: Glide;
  lastNow: Float32Array;
  isOn: boolean;
  /** 0: part of the outline. 1: the neck has closed. 2: in its place. */
  grown: number;
  speed: number;
  /** Seconds since the neck closed or the mark went back in. */
  since: number;
  wait: number;
  /** Direction from the outline to the mark. */
  towards: Point;
  bud: number;
  /** Where the bud lets go. */
  leaves: Point;
  way?: "peel" | "sprout";
  /** Points of the outline on each side that a line peels off from, and in which order. */
  span: number;
  turn: 1 | -1;
  rootPoint: Point;
}

export function createFigure(circle: LiveShape): OrbFigure & { show(shape: LiveShape): void } {
  let shape = circle;
  const outline = restAt(flat(circle.outline));
  let last = outline.now.slice();
  let lastDelta = 0;
  let body: Float32Array = outline.now;
  let marks: Mark[] = [];
  /** Seconds since the shape was asked for; settled at first. */
  let since = SETTLED * 2;
  let isStill = false;
  let isFresh = false;
  const place = { x: 0, y: 0, rotate: 0, scale: 1 };
  const placeBefore = { ...place };
  // A circle bends more with the voice than a shape that has to stay readable.
  let calm = 1;
  let calmBefore = 1;
  const cellLight = createCellLight();

  const isPlain = (): boolean => shape.isCircle && !marks.length && since > SETTLED;
  const speedOf = (now: Float32Array, before: Float32Array): Float32Array =>
    lastDelta && since < SETTLED ? now.map((value, i) => Math.max(-12, Math.min(12, (value - before[i]!) / lastDelta))) : new Float32Array(now.length);

  function show(next: LiveShape): void {
    if (next === shape) return;
    headFor(outline, flat(next.outline), speedOf(outline.now, last));
    Object.assign(placeBefore, place);
    calmBefore = calm;
    // A feature that both shapes have glides over, the nearest of its kind. The others go back into the outline, new ones grow
    // out of it.
    const free = marks.filter((mark) => mark.isOn);
    const taken: number[] = [];
    const fresh: Feature[] = [];
    for (const feature of next.features) {
      const old = free
        .filter((mark) => mark.isRing === feature.isRing)
        .sort((a, b) => distance(a.center, feature.center) - distance(b.center, feature.center))[0];
      if (!old) {
        fresh.push(feature);
        continue;
      }
      free.splice(free.indexOf(old), 1);
      const [start, end] = [pointAt(old.glide.now, 0), pointAt(old.glide.now, old.glide.now.length / 2 - 1)];
      const [first, final] = [feature.points[0]!, feature.points.at(-1)!];
      const isReversed = !feature.isRing && distance(start, first) + distance(end, final) > distance(start, final) + distance(end, first);
      const { points, center: _, ...rest } = feature;
      headFor(old.glide, flat(isReversed ? [...points].reverse() : points), speedOf(old.glide.now, old.lastNow));
      Object.assign(old, rest);
      taken.push(feature.root);
    }
    for (const mark of free) {
      mark.isOn = false;
      headFor(mark.glide, mark.glide.now.slice(), new Float32Array(mark.glide.now.length));
      mark.root = rootOf(mark.center, next.outline, taken);
    }
    fresh.forEach(({ points, ...feature }, i) => {
      const glide = restAt(flat(points));
      marks.push({
        ...feature,
        glide,
        lastNow: glide.now.slice(),
        isOn: true,
        grown: 0,
        speed: 0,
        since: 9,
        // Those that leave go first.
        wait: (free.length ? 0.14 : 0.02) + i * 0.045,
        towards: [0, 0],
        bud: 0,
        leaves: [0, 0],
        span: 0,
        turn: 1,
        rootPoint: [0, 0],
      });
    });
    shape = next;
    since = 0;
    isFresh = true;
  }

  function advance(glide: Glide, isOutline: boolean): void {
    const { from, to, speed, now } = glide;
    const push = carried(since);
    const left = wayLeft(since);
    for (let i = 0; i < now.length; i++) {
      const rest = isOutline ? wayLeft(since - 0.13 * Math.abs(Math.sin(((i >> 1) / OUTLINE) * Math.PI))) : left;
      now[i] = to[i]! + (from[i]! - to[i]!) * rest + speed[i]! * push;
    }
  }

  function grow(mark: Mark, delta: number): void {
    mark.since += delta;
    if (isStill) {
      mark.grown = mark.isOn ? 2 : 0;
      mark.since = 9;
      return;
    }
    if (mark.isOn) {
      if ((mark.wait -= delta) > 0) return;
      if (mark.grown < 1) {
        mark.speed = 4.2;
        mark.grown += delta * 4.2;
        if (mark.grown >= 1) mark.since = 0;
      } else {
        for (let i = 0; i < 4; i++) {
          mark.speed += ((170 * (2 - mark.grown) - 19 * mark.speed) * delta) / 4;
          mark.grown += (mark.speed * delta) / 4;
        }
      }
    } else if (mark.grown > 0) {
      const was = mark.grown;
      mark.speed = 0;
      mark.grown -= delta * (mark.grown > 1 ? 5.5 : 6);
      if (was > 1 && mark.grown <= 1) mark.since = 9;
      if (mark.grown <= 0) {
        mark.grown = 0;
        mark.since = 0;
      }
    }
  }

  /** Moves the points of the outline around `root`; `u` runs from -1 to 1. */
  function dent(root: number, half: number, move: (x: number, y: number, u: number) => Point): void {
    for (let i = -half; i <= half; i++) {
      const at = wrap(root + i) * 2;
      const [x, y] = move(body[at]!, body[at + 1]!, i / half);
      body[at] = x;
      body[at + 1] = y;
    }
  }

  /** What a mark does to the outline: pull, bud, and the neck that snaps back. */
  function shapeRoot(mark: Mark): void {
    const now = outline.now;
    const root = pointAt(now, mark.root);
    const away = distance(mark.center, root) || 1;
    const towards: Point = [(mark.center[0] - root[0]) / away, (mark.center[1] - root[1]) / away];
    const next = pointAt(now, wrap(mark.root + 2));
    const half = Math.round(OUTLINE * 0.07);
    mark.towards = towards;
    mark.rootPoint = root;

    if (!mark.isRing) {
      // A line is the stretch of the outline next to it: it tugs the outline along, then lets go.
      const points = mark.glide.now;
      const [start, end] = [pointAt(points, 0), pointAt(points, points.length / 2 - 1)];
      const span = Math.round(Math.max(6, Math.min(OUTLINE * 0.13, (mark.length * 0.5 * OUTLINE) / 7)));
      const share = clamp01(mark.grown / 2);
      const ringing = mark.since < 0.6 && !mark.isOn ? 0.05 * Math.exp(-9 * mark.since) * Math.sin(22 * mark.since) : 0;
      const pull = Math.min(0.16, away * 0.4) * Math.sin(Math.PI * clamp01(share * 1.5)) - ringing;
      if (!mark.isOn || !mark.way) {
        const [before, after] = [pointAt(now, wrap(mark.root - 4)), pointAt(now, wrap(mark.root + 4))];
        const along = Math.abs((end[0] - start[0]) * (after[0] - before[0]) + (end[1] - start[1]) * (after[1] - before[1]));
        const lengths = (distance(start, end) || 1) * (distance(after, before) || 1);
        if (!mark.way || shape.isLine) mark.way = shape.isLine || along / lengths < 0.7 ? "sprout" : "peel";
      }
      mark.span = span;
      const [low, high] = [pointAt(now, wrap(mark.root - span)), pointAt(now, wrap(mark.root + span))];
      mark.turn = distance(start, low) + distance(end, high) <= distance(start, high) + distance(end, low) ? 1 : -1;
      if (Math.abs(pull) > 0.002)
        dent(mark.root, Math.round(span * 1.4), (x, y, u) => {
          const amount = pull * (1 - u * u) ** 2;
          return [x + towards[0] * amount, y + towards[1] * amount];
        });
      return;
    }

    if (shape.isLine && !mark.isOn) {
      // An outline that closes to a line has no room for a neck: the drop runs into it.
      mark.bud = 0.012;
      mark.leaves = root;
      return;
    }
    const bud = Math.min(0.1, away * 0.24, mark.length * 0.2 + 0.03);
    const reach = Math.min(0.4, away * 0.56);
    mark.bud = bud;
    mark.leaves = [root[0] + towards[0] * reach, root[1] + towards[1] * reach];
    if (mark.grown > 0 && mark.grown < 1) {
      // A round head on a neck that closes.
      const sign = -towards[1] * (next[0] - root[0]) + towards[0] * (next[1] - root[1]) > 0 ? 1 : -1;
      const side: Point = [-towards[1] * sign, towards[0] * sign];
      const share = smooth(mark.grown);
      const head: Point = [root[0] + towards[0] * reach * share, root[1] + towards[1] * reach * share];
      const radius = bud * (0.45 + 0.55 * share);
      const neck = radius * 0.96 * (1 - share ** 3);
      const opening = Math.asin(neck / radius);
      const back = radius * Math.cos(opening);
      const mix = smooth(mark.grown * 2.6);
      dent(mark.root, half, (x, y, u) => {
        let goal: Point;
        if (Math.abs(u) <= 0.5) {
          const angle = (u / 0.5) * (Math.PI - opening);
          goal = [
            head[0] + (towards[0] * Math.cos(angle) + side[0] * Math.sin(angle)) * radius,
            head[1] + (towards[1] * Math.cos(angle) + side[1] * Math.sin(angle)) * radius,
          ];
        } else {
          const out = smooth((Math.abs(u) - 0.5) * 2);
          const to = neck * Math.sign(u);
          goal = [(head[0] - towards[0] * back + side[0] * to) * (1 - out) + x * out, (head[1] - towards[1] * back + side[1] * to) * (1 - out) + y * out];
        }
        return [x + (goal[0] - x) * mix, y + (goal[1] - y) * mix];
      });
      return;
    }
    // The rest of the neck snaps back and rings. When a mark returns, the outline reaches out for it.
    const amount =
      (reach - bud) *
      (mark.grown >= 1
        ? mark.isOn
          ? Math.exp(-11 * mark.since) * Math.cos(24 * mark.since)
          : clamp01(1 - (mark.grown - 1) / 0.35)
        : -0.25 * Math.exp(-9 * mark.since) * Math.sin(22 * mark.since));
    if (Math.abs(amount) > 0.002)
      dent(mark.root, half, (x, y, u) => {
        const push = amount * (1 - Math.abs(u)) ** 2.2;
        return [x + towards[0] * push, y + towards[1] * push];
      });
  }

  /** From the units of the shape to shares of the orb's size. */
  function toOrb(points: Float32Array, base: number): Float32Array {
    const size = base * place.scale;
    const cos = Math.cos(place.rotate) * size;
    const sin = Math.sin(place.rotate) * size;
    const out = new Float32Array(points.length);
    for (let i = 0; i < points.length; i += 2) {
      out[i] = place.x + points[i]! * cos - points[i + 1]! * sin;
      out[i + 1] = place.y + points[i]! * sin + points[i + 1]! * cos;
    }
    return out;
  }

  function bodyRibbon({ strands, base }: OrbPose): Ribbon {
    const points = toOrb(body, base);
    const normals = normalsOf(points, true, 2);
    const size = base * place.scale;
    const lines: RibbonStrand[] = strands.map(({ presence }) => ({
      offset: new Float32Array(OUTLINE),
      width: new Float32Array(OUTLINE),
      inner: 0.25,
      strength: presence,
    }));
    // How straight the line is around each point: 1 straight, 0.5 a right angle, 0 where it turns back.
    const straight = Float32Array.from({ length: OUTLINE }, (_, i) => {
      const [before, after] = [wrap(i - 3) * 2, wrap(i + 3) * 2];
      return (normals[before]! * normals[after]! + normals[before + 1]! * normals[after + 1]! + 1) / 2;
    });
    /** Sticks out: the end of a line, not a cut that goes inwards. */
    const isTip = (i: number): boolean => {
      const [before, after] = [wrap(i - 3) * 2, wrap(i + 3) * 2];
      const x = points[i * 2]! - (points[before]! + points[after]!) / 2;
      const y = points[i * 2 + 1]! - (points[before + 1]! + points[after + 1]!) / 2;
      return x * normals[i * 2]! + y * normals[i * 2 + 1]! > 0;
    };
    for (let i = 0; i < OUTLINE; i++) {
      const [nx, ny] = [normals[i * 2]!, normals[i * 2 + 1]!];
      // The strands run together in a sharp corner and at an end, or they knot and fray. A corner gets thinner, an end stays round.
      const thin = straight[i]!;
      let least = 1;
      for (let j = i - 4; j <= i + 4; j++) if (isTip(wrap(j))) least = Math.min(least, straight[wrap(j)]!);
      const full = Math.max(0.5, thin, clamp01(1.4 - 5 * least));
      const angle = (i / OUTLINE) * TAU - Math.PI / 2;
      const lift = (points[i * 2]! - place.x) * nx + (points[i * 2 + 1]! - place.y) * ny;
      strands.forEach((strand, k) => {
        if (strand.presence < 0.01) return;
        lines[k]!.offset[i] = (lift * (strand.radius(angle) / base - 1) * calm + strand.x * nx + strand.y * ny) * thin;
        lines[k]!.width[i] = (strand.width(angle) / base) * size * full;
      });
    }
    return { isClosed: true, count: OUTLINE, points, normals, strands: lines, halo: 0.045 };
  }

  /** Six strands of a mark, `at` answers offset and width in units of the shape. */
  const strandsOf = (count: number, { strands, base }: OrbPose, strength: number, at: (i: number, k: number) => readonly [number, number]): RibbonStrand[] => {
    const size = base * place.scale;
    return strands.map(({ presence }, k) => {
      const offset = new Float32Array(count);
      const width = new Float32Array(count);
      if (presence >= 0.01)
        for (let i = 0; i < count; i++) {
          const [away, wide] = at(i, k);
          offset[i] = away * size;
          width[i] = wide * size;
        }
      return { offset, width, inner: 1, strength: presence * strength };
    });
  };

  /** It leaves as a drop, round and with a short tail towards the outline, and takes its own form on the way. */
  function ringRibbon(mark: Mark, index: number, pose: OrbPose, time: number): Ribbon {
    const way = mark.grown - 1;
    const share = Math.max(0, Math.min(1.15, way));
    const [cx, cy] = mark.center;
    const x = mark.leaves[0] + (cx - mark.leaves[0]) * way;
    const y = mark.leaves[1] + (cy - mark.leaves[1]) * way;
    const tail = mark.isOn ? 0.12 * Math.exp(-13 * mark.since) : 0.1 * clamp01(1 - way / 0.5);
    const blink = isStill ? 1 : 1 - Math.exp(-((((time % 3.7) - 3.4) / 0.07) ** 2));
    const lid = mark.isEye ? 1 - (1 - Math.max(0.16, blink)) * clamp01(share) : 1;
    const own = mark.glide.now;
    const points = new Float32Array(own.length);
    for (let i = 0; i < RING; i++) {
      const angle = (i / RING) * TAU;
      const [sin, cos] = [Math.sin(angle), -Math.cos(angle)];
      const pull = tail * Math.max(0, -(sin * mark.towards[0] + cos * mark.towards[1])) ** 4;
      points[i * 2] = x + sin * mark.bud * (1 - share) + (own[i * 2]! - cx) * share - mark.towards[0] * pull;
      points[i * 2 + 1] = y + (cos * mark.bud * (1 - share) + (own[i * 2 + 1]! - cy) * share) * lid - mark.towards[1] * pull;
    }
    const placed = toOrb(points, pose.base);
    const strands = strandsOf(RING, pose, 1, (i, k) => {
      const angle = (i / RING) * TAU;
      const phase = time * PHASES[k]! + k * 1.9 + index;
      const lane = k / 5 - 0.5;
      return [
        0.008 * Math.sin(2 * angle + phase * 0.7) + 0.006 * Math.sin(3 * angle - phase) + lane * 0.013,
        0.008 + 0.017 * (0.5 + 0.5 * Math.cos(angle - phase)) ** 2,
      ];
    });
    return { isClosed: true, count: RING, points: placed, normals: normalsOf(placed, true), strands, halo: MARK_HALO };
  }

  /** Points of an open line on its way out of the outline. */
  function openLine(mark: Mark, voice: number): Float32Array {
    const share = clamp01(mark.grown / 2);
    const own = mark.glide.now;
    const out = new Float32Array(own.length);
    const end = LINE - 1;
    if (mark.way === "sprout") {
      // It points away from the outline and shoots out of it like a blade of grass.
      const isForward = distance(pointAt(own, 0), mark.rootPoint) < distance(pointAt(own, end), mark.rootPoint);
      const at = (i: number): Point => pointAt(own, isForward ? i : end - i);
      const first = at(0);
      const late = 1 - smooth(share);
      for (let i = 0; i <= end; i++) {
        const along = i * share;
        const before = Math.min(end - 1, Math.floor(along));
        const [from, to] = [at(before), at(before + 1)];
        out[i * 2] = from[0] + (to[0] - from[0]) * (along - before) + (mark.rootPoint[0] - first[0]) * late;
        out[i * 2 + 1] = from[1] + (to[1] - from[1]) * (along - before) + (mark.rootPoint[1] - first[1]) * late;
      }
      return out;
    }
    // Its middle lets go first, its ends last.
    const open = mark.isMouth ? 1 + 1.2 * voice : 1;
    const middle = mark.center[1];
    const more = mark.grown > 2 ? (mark.grown - 2) * 0.35 : 0;
    for (let i = 0; i <= end; i++) {
      const u = (2 * i) / end - 1;
      const free = smooth(share * 1.45 - 0.45 * u * u);
      const on = mark.root + u * mark.span * mark.turn + OUTLINE;
      const before = Math.floor(on);
      const [from, to] = [pointAt(body, wrap(before)), pointAt(body, wrap(before + 1))];
      const x = from[0] + (to[0] - from[0]) * (on - before);
      const y = from[1] + (to[1] - from[1]) * (on - before);
      out[i * 2] = x + (own[i * 2]! - x) * free + mark.towards[0] * more;
      out[i * 2 + 1] = y + (middle + (own[i * 2 + 1]! - middle) * open - y) * free + mark.towards[1] * more;
    }
    return out;
  }

  function lineRibbon(mark: Mark, pose: OrbPose, time: number): Ribbon {
    const share = clamp01(mark.grown / 2);
    const own = openLine(mark, pose.voice);
    const count = SAMPLES + 1;
    const points = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const along = (i / SAMPLES) * (LINE - 1);
      const before = Math.min(LINE - 2, Math.floor(along));
      for (const axis of [0, 1]) {
        const from = own[before * 2 + axis]!;
        points[i * 2 + axis] = from + (own[before * 2 + 2 + axis]! - from) * (along - before);
      }
    }
    const placed = toOrb(points, pose.base);
    const swing = (0.022 + (mark.isMouth ? 0.05 : 0.015) * (0.08 + pose.voice)) * share * Math.min(1, mark.length / 0.7);
    const strands = strandsOf(count, pose, clamp01(share * 6), (i, k) => {
      const at = i / SAMPLES;
      const phase = time * PHASES[k]! + k * 1.9;
      const lane = k / 5 - 0.5;
      return [
        Math.sin(Math.PI * at) ** 0.7 * swing * (lane * 1.3 + 0.75 * Math.sin(at * 5 + phase)),
        Math.sqrt(1 - (2 * at - 1) ** 12) * (0.013 + 0.02 * (0.5 + 0.5 * Math.sin(at * 4 + phase)) ** 2),
      ];
    });
    return { isClosed: false, count, points: placed, normals: normalsOf(placed, false, 2), strands, halo: MARK_HALO };
  }

  function ribbons(frame: EffectFrame, pose: OrbPose): Ribbon[] {
    const time = frame.time;
    const out = [bodyRibbon(pose)];
    marks.forEach((mark, i) => {
      if (mark.isRing ? mark.grown >= 1 : mark.grown > 0 && mark.span > 0)
        out.push(mark.isRing ? ringRibbon(mark, i, pose, time) : lineRibbon(mark, pose, time));
    });
    return out;
  }

  return {
    show,
    get isCircle() {
      return isPlain();
    },
    step(time, delta, still) {
      isStill = still;
      if (isPlain()) return false;
      // The first frame after a change shows the old picture, whatever time has passed since the last one.
      const passed = isFresh ? 0 : delta;
      isFresh = false;
      since = still ? SETTLED * 3 : since + passed;
      last = outline.now.slice();
      lastDelta = passed;
      advance(outline, true);
      marks = marks.filter((mark) => mark.isOn || mark.grown > 0 || mark.since < 0.6);
      for (const mark of marks) {
        mark.lastNow = mark.glide.now.slice();
        advance(mark.glide, false);
        mark.center = centerOf(mark.glide.now);
        grow(mark, passed);
      }
      if (still) marks = marks.filter((mark) => mark.isOn);
      body = outline.now.slice();
      for (const mark of marks) shapeRoot(mark);

      const tone = clamp01(1 - wayLeft(since));
      const goal = shape.move?.(time, since) ?? {};
      const blend = (key: keyof typeof place, rest: number): number => (goal[key] ?? rest) * tone + placeBefore[key] * (1 - tone);
      place.x = blend("x", 0);
      place.y = blend("y", 0);
      place.rotate = still ? 0 : blend("rotate", 0);
      place.scale = blend("scale", 1);
      calm = calmBefore + ((shape.isCircle ? 1 : 0.45) - calmBefore) * tone;
      return since < SETTLED || marks.some((mark) => !mark.isOn || Math.abs(mark.grown - 2) > 0.004);
    },
    fill(frame, pose, canvas, strength) {
      fillRibbons(ribbons(frame, pose), canvas, strength);
    },
    light(frame, pose) {
      return cellLight(ribbons(frame, pose), frame);
    },
  };
}
