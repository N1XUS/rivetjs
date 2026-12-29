// `@rivetjs/cdk/effects/orb-shapes`: which line is the body, where features grow from, eyes and mouth, and how a figure moves
// from one shape to the next. Numbers only; reading SVG needs a browser (`orb-shapes.browser.test.tsx`).
import { expect, test } from "vitest";
import type { EffectFrame } from "../effects/index.ts";
import type { OrbPose } from "../effects/orb.ts";
import { createFigure } from "../effects/orb-shapes/figure.ts";
import { figureOf, OUTLINE, type Point } from "../effects/orb-shapes/outline.ts";
import { SHAPES } from "../effects/orb-shapes/shapes.ts";
import { createOrbFigure } from "../effects/orb-shapes/index.tsx";

const ring = (x: number, y: number, radius: number, count = 40): Point[] =>
  Array.from({ length: count }, (_, i) => [x + radius * Math.cos((i / count) * 2 * Math.PI), y + radius * Math.sin((i / count) * 2 * Math.PI)]);
const strokesOf = (name: keyof typeof SHAPES) => SHAPES[name].strokes as Exclude<(typeof SHAPES)[typeof name]["strokes"], string>;

const POSE: OrbPose = {
  base: 0.3,
  voice: 0,
  strands: Array.from({ length: 6 }, (_, k) => ({ presence: 1, x: 0, y: 0, radius: () => 0.3 * (1 + (k / 5 - 0.5) * 0.06), width: () => 0.01 })),
};
const FRAME = { columns: 100, rows: 100, cell: 2, width: 200, height: 200, size: 1, time: 0 } as EffectFrame;
/** The strength at a place, from -0.5 to 0.5. */
const at = (light: Float32Array, x: number, y: number): number => light[Math.round((y + 0.5) * 100 - 0.5) * 100 + Math.round((x + 0.5) * 100 - 0.5)]!;
const run = (figure: { step(time: number, delta: number, still: boolean): boolean }, seconds: number): boolean => {
  let isMoving = true;
  for (let t = 0; t < seconds; t += 1 / 60) isMoving = figure.step(t, 1 / 60, false);
  return isMoving;
};

const live = (name: "circle" | "smile" | "star" | "check") => ({ ...figureOf(strokesOf(name))!, isCircle: name === "circle" });
/** The points of the outline as the first strand draws it. */
function outlineOf(figure: ReturnType<typeof createFigure>): Float32Array {
  const points: number[] = [];
  const canvas = { canvas: { width: 1 }, fill: () => {} } as unknown as CanvasRenderingContext2D;
  class Path {
    moveTo(x: number, y: number): void {
      points.push(x, y);
    }
    lineTo(x: number, y: number): void {
      points.push(x, y);
    }
    closePath(): void {}
  }
  const known = globalThis.Path2D;
  globalThis.Path2D = Path as never;
  figure.fill(FRAME, POSE, canvas, 1);
  globalThis.Path2D = known;
  return Float32Array.from(points.slice(0, OUTLINE * 2));
}
/** How often a closed line runs through itself. */
function crossingsOf(line: Float32Array): number {
  const count = line.length / 2;
  const side = (a: number, b: number, c: number): number =>
    Math.sign((line[b * 2]! - line[a * 2]!) * (line[c * 2 + 1]! - line[a * 2 + 1]!) - (line[b * 2 + 1]! - line[a * 2 + 1]!) * (line[c * 2]! - line[a * 2]!));
  let crossings = 0;
  for (let i = 0; i < count; i++)
    for (let j = i + 2; j < count; j++) {
      const [a, b, c, d] = [i, i + 1, j, (j + 1) % count];
      if (d !== a && side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b)) crossings++;
    }
  return crossings;
}

test("the largest closed line is the body, whatever the units and the order", () => {
  const face = figureOf([{ points: ring(380, 380, 10) }, { points: ring(620, 380, 10) }, { points: ring(500, 500, 400) }])!;
  expect(face.isLine).toBe(false);
  expect(face.outline).toHaveLength(OUTLINE);
  // The radius of the circle is 1, the first point is the top and the line runs clockwise.
  for (const [x, y] of face.outline) expect(Math.hypot(x, y)).toBeCloseTo(1, 1);
  expect(face.outline[0]![1]).toBeCloseTo(-1, 1);
  expect(face.outline[OUTLINE / 4]![0]).toBeCloseTo(1, 1);
  expect(face.features).toHaveLength(2);
  expect(face.features.every((feature) => feature.isRing && feature.isEye)).toBe(true);
});

test("a face has two eyes and a mouth, and every feature has a place of its own on the outline", () => {
  const { features } = figureOf(strokesOf("smile"))!;
  expect(features.filter((feature) => feature.isEye)).toHaveLength(2);
  expect(features.filter((feature) => feature.isMouth)).toHaveLength(1);
  const roots = features.map((feature) => feature.root).sort((a, b) => a - b);
  for (let i = 1; i < roots.length; i++) expect(roots[i]! - roots[i - 1]!).toBeGreaterThan(OUTLINE * 0.08);
  // An exclamation mark is not a face.
  const warning = figureOf(strokesOf("triangle"))!;
  expect(warning.features).toHaveLength(2);
  expect(warning.features.some((feature) => feature.isEye || feature.isMouth)).toBe(false);
});

/** Points along two arcs or more, as a finger draws them. */
const arc = (x: number, y: number, radius: number, from: number, to: number, count = 40): Point[] =>
  Array.from({ length: count }, (_, i) => {
    const angle = ((from + ((to - from) * i) / (count - 1)) * Math.PI) / 180;
    return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)];
  });
/** How far the outline comes into the space between two places. */
const nearest = (outline: readonly Point[], x: number, y: number): number => Math.min(...outline.map((point) => Math.hypot(point[0] - x, point[1] - y)));

test("a drawn line with a wide gap stays open: a 3 does not become a B", () => {
  const three = figureOf([{ points: [...arc(0, -10, 10, -160, 90), ...arc(0, 10, 10, -90, 160)] }])!;
  expect(three.isLine).toBe(true);
  // Nothing stands where a B has its back.
  const left = Math.min(...three.outline.map(([x]) => x));
  expect(nearest(three.outline, left, 0)).toBeGreaterThan(0.4);
  expect(figureOf([{ points: arc(0, 0, 10, 40, 320) }])!.isLine).toBe(true);
  expect(figureOf([{ points: [[-10, -20], ...arc(0, 0, 10, 180, 0), [10, -20]] }])!.isLine).toBe(true);
});

test("a circle drawn by hand is closed, with a small gap or with an end that runs over the start", () => {
  for (const to of [330, 360, 395]) {
    const circle = figureOf([{ points: arc(0, 0, 10, 0, to, 80) }])!;
    expect(circle.isLine).toBe(false);
    // Round all the way: the piece that ran over is gone.
    for (const [x, y] of circle.outline) expect(Math.abs(Math.hypot(x, y) - 1)).toBeLessThan(0.08);
    expect(crossingsOf(Float32Array.from(circle.outline.flat()))).toBe(0);
  }
});

test("without a closed line the longest one is the body, walked there and back", () => {
  const check = figureOf(strokesOf("check"))!;
  expect(check.isLine).toBe(true);
  expect(check.outline).toHaveLength(OUTLINE);
  expect(check.features).toHaveLength(0);
});

test("nothing to draw is nothing", () => {
  expect(figureOf([])).toBeUndefined();
  expect(figureOf([{ points: [[1, 1]] }])).toBeUndefined();
  expect(
    figureOf([
      {
        points: [
          [1, 1],
          [1, 1],
        ],
      },
    ]),
  ).toBeUndefined();
  expect(
    figureOf([
      {
        points: [
          [0, 0],
          [Number.NaN, 4],
        ],
      },
    ]),
  ).toBeUndefined();
});

test("a circle leaves the drawing to the orb; a shape takes over and gives it back", () => {
  const figure = createOrbFigure();
  expect(figure.isCircle).toBe(true);
  expect(figure.palette).toBeUndefined();
  figure.show("smile");
  expect(figure.isCircle).toBe(false);
  expect(figure.palette).toBe(SHAPES.smile.palette);
  expect(run(figure, 0.3)).toBe(true);
  expect(run(figure, 3)).toBe(false);
  figure.show("circle");
  expect(figure.isCircle).toBe(false);
  run(figure, 3);
  expect(figure.isCircle).toBe(true);
});

test("a feature is part of the outline first and stands free in the end", () => {
  const figure = createOrbFigure();
  figure.show("smile");
  figure.step(0, 1 / 60, false);
  // The left eye is at -0.34, -0.21 radii.
  const eye = (): number => at(figure.light(FRAME, POSE), -0.34 * 0.3 - 0.0225, -0.21 * 0.3);
  const before = eye();
  run(figure, 2);
  expect(eye()).toBeGreaterThan(before + 0.2);
  // Between the eyes there is no light.
  expect(at(figure.light(FRAME, POSE), 0, -0.21 * 0.3)).toBeLessThan(eye() / 4);
});

test("a change that is turned around halfway goes on from its place, at its speed", () => {
  const figure = createFigure(live("circle"));
  const drawn = (): Float32Array => outlineOf(figure);
  const step = (): Float32Array => (figure.step(0, 1 / 60, false), drawn());
  const furthest = (a: Float32Array, b: Float32Array): number => a.reduce((most, value, i) => Math.max(most, Math.abs(value - b[i]!)), 0);
  figure.show(live("star"));
  let last = step();
  let usual = 0;
  for (let i = 0; i < 10; i++) {
    const next = step();
    usual = Math.max(usual, furthest(next, last));
    last = next;
  }
  figure.show(live("check"));
  const turned = step();
  expect(furthest(turned, last)).toBeLessThan(0.002);
  // Not one picture later: the speed is still there.
  expect(furthest(step(), turned)).toBeLessThan(usual * 3);
});

test("an outline that becomes an open line closes like a mouth, it does not crumple", () => {
  const arc = (x: number, y: number, radius: number, from: number, to: number): Point[] =>
    Array.from({ length: 40 }, (_, i) => {
      const angle = ((from + ((to - from) * i) / 39) * Math.PI) / 180;
      return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)];
    });
  const cloud = { ...figureOf([{ points: [...arc(9, 10, 7, 135.6, 343.4), ...arc(17.5, 12.5, 4.5, -90, 56.2)], isClosed: false }])!, isCircle: false };
  expect(cloud.isLine).toBe(true);
  for (const shape of [cloud, live("check")]) {
    const figure = createFigure(live("circle"));
    figure.show(shape);
    // As long as both sides of the outline are apart.
    for (let ms = 0; ms < 150; ms += 1000 / 60) {
      figure.step(0, 1 / 60, false);
      expect(crossingsOf(outlineOf(figure))).toBe(0);
    }
  }
});

test("with reduced motion a new shape is there at once", () => {
  const figure = createOrbFigure();
  figure.show("triangle");
  expect(figure.step(0, 1 / 60, true)).toBe(false);
  expect(at(figure.light(FRAME, POSE), 0.012, -0.11 * 0.3)).toBeGreaterThan(0.2);
});
