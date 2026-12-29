import { isIn } from "../plan.ts";
import type { Box, GardenHead, GardenShape, GardenZone, Point } from "../plan.ts";

/** How deep a bed is for each of its rows, in units. */
const ROW = 19;

/** One row of a bed. */
interface BedRow {
  /** The ground of the row, a little higher than the bed. */
  box: Box;
  /** The place of every plant in the row. */
  plants: readonly Point[];
}

/** The rows of a bed, spread evenly, with the place of every plant in them. */
export function bedRows({ box: [a, b, c, d] }: GardenZone): BedRow[] {
  const count = Math.max(1, Math.round((d - b - 12) / ROW));
  const deep = (d - b - 12) / count;
  const each = Math.max(1, Math.round((c - a - 24) / 15));
  return Array.from({ length: count }, (_, i) => {
    const top = b + 6 + i * deep + (deep - 11) / 2;
    return {
      box: [a + 9, top, c - 9, top + 11],
      plants: Array.from({ length: each }, (_, n): Point => [
        a + 12 + ((c - a - 24) * (n + 0.5)) / each,
        top + 5.5,
      ]),
    };
  });
}

/** Where water comes out in a zone and how far it goes: drops along rows and around trees, sprinklers side by side on a lawn. */
export function zoneHeads(garden: GardenShape, zone: GardenZone): readonly GardenHead[] {
  if (zone.heads) return zone.heads;
  if (zone.kind === "bed") return dropsInBed(zone);
  const trees = zone.kind === "trees" ? (garden.trees ?? []).filter(({ at }) => isIn(zone.box, ...at)) : [];
  return trees.length ? trees.map(({ at, size }) => [...at, size * 2.3]) : sprinklers(zone.box);
}

/** Drops at every third plant, not at the same ones in rows side by side. */
const dropsInBed = (zone: GardenZone): GardenHead[] =>
  bedRows(zone).flatMap(({ plants }, i) =>
    plants.filter((_, n) => n % 3 === i % 2).map(([x, y]): GardenHead => [x, y, 30]),
  );

/** So many sprinklers along the longer side that together they reach every corner. */
function sprinklers([a, b, c, d]: Box): GardenHead[] {
  const isWide = c - a >= d - b;
  const [long, short] = isWide ? [c - a, d - b] : [d - b, c - a];
  const count = Math.max(1, Math.round(long / (short * 1.25)));
  const reach = Math.hypot(long / count / 2, short / 2) * 1.04;
  return Array.from({ length: count }, (_, n) => {
    const along = (long * (n + 0.5)) / count;
    return isWide ? [a + along, (b + d) / 2, reach] : [(a + c) / 2, b + along, reach];
  });
}
