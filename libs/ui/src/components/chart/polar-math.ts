import type { Point } from "./chart-math.ts";

/** Writes a number for a path, with three decimals at most. */
const fmt = (n: number) => (Math.round(n * 1000) / 1000).toString();
const RAD = Math.PI / 180;

/**
 * The point at radius `r` and angle `a` around (50, 50). Angles are degrees, counter-clockwise from 3 o'clock, so a sweep to a
 * smaller angle runs clockwise on screen.
 */
export function polar(r: number, a: number): Point {
  return { x: 50 + r * Math.cos(a * RAD), y: 50 - r * Math.sin(a * RAD) };
}

/** Writes the point at radius `r` and angle `a` for a path. */
const place = (r: number, a: number): string => {
  const p = polar(r, a);
  return `${fmt(p.x)} ${fmt(p.y)}`;
};

/** Writes an arc of radius `r` that ends at angle `to`. */
const arc = (r: number, to: number, isLarge: boolean, isClockwise: boolean): string =>
  `A${fmt(r)} ${fmt(r)} 0 ${Number(isLarge)} ${Number(isClockwise)} ${place(r, to)}`;

/** A ring sector (or a pie slice when `inner` is 0) from angle `a0` to `a1`. A sweep of 360° or more is a full ring. */
export function sectorPath(outer: number, inner: number, a0: number, a1: number): string {
  const span = Math.abs(a1 - a0);
  if (span >= 359.999) return ringPath(outer, inner, a0, a1);
  const isLarge = span > 180;
  const isClockwise = a1 < a0;
  const edge = `M${place(outer, a0)} ${arc(outer, a1, isLarge, isClockwise)}`;
  if (inner <= 0) return `${edge} L50 50 Z`;
  return `${edge} L${place(inner, a1)} ${arc(inner, a0, isLarge, !isClockwise)} Z`;
}

/** A full ring, each edge as two half arcs: one SVG arc cannot end where it starts. */
function ringPath(outer: number, inner: number, a0: number, a1: number): string {
  const mid = a0 + (a1 - a0) / 2;
  const isClockwise = a1 < a0;
  const edge = `M${place(outer, a0)} ${arc(outer, mid, false, isClockwise)} ${arc(outer, a1, false, isClockwise)} Z`;
  if (inner <= 0) return edge;
  const hole = `M${place(inner, a0)} ${arc(inner, mid, false, !isClockwise)} ${arc(inner, a0, false, !isClockwise)} Z`;
  return `${edge} ${hole}`;
}

/** A closed polygon through the points (radar shapes, polygon grids). */
export function polygonPath(points: Point[]): string {
  return points.map((p, i) => `${i ? "L" : "M"}${fmt(p.x)} ${fmt(p.y)}`).join(" ") + " Z";
}

/** A circle as a path (circular grids). */
export function circlePath(r: number): string {
  return `M${fmt(50 - r)} 50 A${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(50 + r)} 50 A${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(50 - r)} 50 Z`;
}

/** The part of a circle that one value takes, in degrees. */
export interface Sector {
  /** Angle where the sector begins. */
  a0: number;
  /** Angle where the sector ends. */
  a1: number;
  /** Angle in the middle, where a label stands. */
  mid: number;
}

/** Splits [start, end] into one sector per value (proportional), with `pad` degrees between neighbours. */
export function splitAngles(values: number[], start: number, end: number, pad: number): Sector[] {
  const total = values.reduce((sum, v) => sum + Math.max(0, v), 0);
  const direction = end < start ? -1 : 1;
  const span = Math.abs(end - start);
  const count = values.filter((v) => v > 0).length;
  const padding = count > 1 ? Math.min(pad, span / count / 2) : 0;
  const free = span - padding * count;
  let at = start;
  return values.map((v) => {
    const length = total ? (Math.max(0, v) / total) * free : 0;
    const margin = v > 0 ? (direction * padding) / 2 : 0;
    const a0 = at + margin;
    const a1 = a0 + direction * length;
    at = a1 + margin;
    return { a0, a1, mid: (a0 + a1) / 2 };
  });
}
