// `@rivetjs/cdk/rover-map` without a browser: the way of a robot through a home and around it.
import { expect, test } from "vitest";
import { roverArea, roverAt, roverPath } from "../rover-map/path.ts";
import type { RoverPoint } from "../rover-map/track.ts";
import { HOME } from "./home-fixture.ts";

const DOCK = [168, 218] as const;
/** The least distance between the way and any wall. */
const nearest = (points: readonly RoverPoint[]): number => {
  let least = Infinity;
  for (let i = 1; i < points.length; i++)
    for (let n = 0; n <= 20; n++) {
      const [[a, b], [c, d]] = [points[i - 1]!, points[i]!];
      const [x, y] = [a + ((c - a) * n) / 20, b + ((d - b) * n) / 20];
      for (const [e, f, g, h] of HOME.walls) {
        const [u, v] = [Math.max(Math.min(e, g), Math.min(x, Math.max(e, g))), Math.max(Math.min(f, h), Math.min(y, Math.max(f, h)))];
        least = Math.min(least, Math.hypot(x - u, y - v));
      }
    }
  return least;
};

test("goes through the gaps in the walls, never through a wall", () => {
  const { points } = roverPath(HOME, { order: ["kitchen", "bath", "bedroom"], from: DOCK, to: DOCK });
  expect(nearest(points)).toBeGreaterThan(9.5);
  expect(points[0]!.slice(0, 2)).toEqual([...DOCK]);
  expect(points.at(-1)!.slice(0, 2)).toEqual([...DOCK]);
  // To the kitchen through the living room.
  const parts = points.map(([, , , part]) => part).filter((part, i, all) => part !== all[i - 1]);
  expect(parts.slice(0, 3)).toEqual(["hall", "living", "kitchen"]);
});

test("works in lanes, in the order it was given, and covers the room", () => {
  const { points } = roverPath(HOME, { order: ["bath", "hall"], from: DOCK });
  const done = points.filter(([, , isWorking]) => isWorking);
  expect([...new Set(done.map(([, , , part]) => part))]).toEqual(["bath", "hall"]);
  const rows = [...new Set(done.filter(([, , , part]) => part === "bath").map(([, y]) => Math.round(y)))].sort((a, b) => a - b);
  // From wall to wall, and no lane left out.
  expect(rows[0]).toBe(134 + 13);
  expect(rows.at(-1)).toBe(232 - 13);
  for (let i = 1; i < rows.length; i++) expect(rows[i]! - rows[i - 1]!).toBeLessThanOrEqual(18);
});

test("in the garden it goes around the house and the well", () => {
  const { points } = roverPath(HOME, { place: "garden", order: ["back"], from: [-34, 320] });
  for (let i = 1; i < points.length; i++)
    for (let n = 0; n <= 20; n++) {
      const [[a, b], [c, d]] = [points[i - 1]!, points[i]!];
      const [x, y] = [a + ((c - a) * n) / 20, b + ((d - b) * n) / 20];
      expect(x > 0 && x < 360 && y > 0 && y < 240).toBe(false);
      expect(Math.hypot(x + 24, y - 58)).toBeGreaterThan(30);
    }
});

test("a room without a way in, a room that is not there", () => {
  const closed = { ...HOME, walls: [...HOME.walls, [212, 48, 212, 94] as const] };
  const { points } = roverPath(closed, { order: ["kitchen"], from: DOCK });
  expect(points.at(-1)![3]).toBe("kitchen");
  expect(points[1]).toEqual([225, 121, false, "kitchen"]);
  expect(roverPath(HOME, { order: ["cellar"], from: DOCK })).toEqual({ points: [[...DOCK, false, "hall"]], length: 0 });
  expect(roverPath(HOME, { order: ["cellar", "hall"], from: DOCK }).length).toBeGreaterThan(300);
});

test("where it is after some way: the track ends there", () => {
  const path = roverPath(HOME, { order: ["hall"], from: DOCK, to: DOCK });
  const half = roverAt(path, path.length / 2);
  expect(half.track.at(-1)!.slice(0, 2)).toEqual([...half.at]);
  expect(half.part).toBe("hall");
  expect(roverAt(path, 0).at).toEqual([...DOCK]);
  expect(roverAt(path, 1e9).at).toEqual([...DOCK]);
  expect(roverAt(path, 1e9).track.length).toBe(path.points.length);
  const way = half.track.reduce((sum, [x, y], i, all) => (i ? sum + Math.hypot(x - all[i - 1]![0], y - all[i - 1]![1]) : 0), 0);
  expect(way).toBeCloseTo(path.length / 2);
});

test("ground of some rooms", () => {
  expect(roverArea(HOME, "home", ["hall", "bath"])).toBe((232 - 146) * 98 + 120 * 98);
  expect(roverArea(HOME, "garden", ["hall"])).toBe(0);
});
