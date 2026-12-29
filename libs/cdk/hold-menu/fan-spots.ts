import { clamp } from "../gestures/index.tsx";
import type { HoldPoint } from "./types.ts";

/** From the finger to the middle of an action. The larger ones are for corners, where only a quarter of a circle is left. */
const RADII = [96, 120, 148, 180];
/** Between the middles of two actions, along the arc. */
const APART = 63;
/** Half the size of an action, from its middle to its side. */
export const HALF = 26;
/** From the middle of an action to the edge of the screen, at least. */
const EDGE = HALF + 8;
/** From one direction that is tried to the next, in radians. */
const TURN = 0.06;

/** Middles of `count` actions around `point`: towards the middle of the screen, up if there is room, never over an edge. */
export function fanSpots(point: HoldPoint, count: number, width: number, height: number): HoldPoint[] {
  if (!count) return [];
  const { spots, over } = bestArc(point, count, width, height);
  // The last few pixels, for a finger right in the corner.
  const xs = spots.map((spot) => spot.x);
  const ys = spots.map((spot) => spot.y);
  const dx = over && wayInward(xs, width);
  const dy = over && wayInward(ys, height);
  const moved = spots.map(({ x, y }) => ({ x: x + dx, y: y + dy }));
  // Read from left to right, whichever way the arc turned.
  return moved[0]!.x > moved[count - 1]!.x ? moved.reverse() : moved;
}

/** An arc of actions and how much of it leaves the screen. */
interface Arc {
  /** The middles of the actions, in the order of the arc. */
  spots: HoldPoint[];
  /** Pixels over the edges of the screen, all actions together. */
  over: number;
}

/** Turns away from the wanted direction, and then takes a larger circle, until nothing leaves the screen. */
function bestArc(point: HoldPoint, count: number, width: number, height: number): Arc {
  const wanted = Math.atan2(height * 0.32 - point.y, width / 2 - point.x);
  let best: Arc = { spots: [], over: Infinity };
  for (const radius of RADII) {
    for (let away = 0; away <= Math.PI && best.over > 0; away += TURN) {
      for (const angle of [wanted + away, wanted - away]) {
        const spots = arcAround(point, count, angle, radius);
        const over = pixelsOver(spots, width, height);
        if (over < best.over - 0.01) best = { spots, over };
      }
    }
  }
  return best;
}

/** Actions side by side on a circle around `point`, with the middle one in the direction `angle`. */
const arcAround = (point: HoldPoint, count: number, angle: number, radius: number): HoldPoint[] =>
  Array.from({ length: count }, (_, i) => {
    const turn = angle + ((i - (count - 1) / 2) * APART) / radius;
    return { x: point.x + Math.cos(turn) * radius, y: point.y + Math.sin(turn) * radius };
  });

/** How far the actions reach over the edges of the screen, added up. */
const pixelsOver = (spots: HoldPoint[], width: number, height: number): number =>
  spots.reduce(
    (sum, { x, y }) =>
      sum + Math.max(0, EDGE - x, x - width + EDGE) + Math.max(0, EDGE - y, y - height + EDGE),
    0,
  );

/** What has to be added to all places so that none is over the edge on this axis. */
const wayInward = (values: number[], size: number): number =>
  Math.max(0, EDGE - Math.min(...values)) - Math.max(0, Math.max(...values) - size + EDGE);

/** From the middle of the name to the edge of the screen, at least. */
const WORD_EDGE = 96;
/** Between the name and the nearest action. */
const WORD_GAP = 24;
/** How high the line with the name is. */
const WORD_HEIGHT = 36;

/** Where the name of the marked action stands: above the arc, or below it when there is no room. */
export function wordPlace(spots: HoldPoint[], point: HoldPoint, width: number): HoldPoint {
  const xs = spots.map((spot) => spot.x);
  const ys = spots.map((spot) => spot.y);
  const above = Math.min(...ys) - HALF - WORD_GAP - WORD_HEIGHT;
  return {
    x: clamp((Math.min(...xs) + Math.max(...xs)) / 2, WORD_EDGE, width - WORD_EDGE),
    y: above >= 16 ? above : Math.max(...ys, point.y) + HALF + WORD_GAP,
  };
}
