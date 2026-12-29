import type { CashflowMove } from "./plan.ts";

/** The field is as wide as this at least; the first one also counts for everything narrower. */
export const WIDTHS = [250, 480, 720] as const;
/** Two bills closer than this many pixels would touch. */
const APART = 42;

/** A bill that has found its row already. */
interface PlacedBill {
  /** Number of the day it stands on. */
  day: number;
  /** Rows above the lowest one, which is 0. */
  level: number;
}

/** Puts bills that would touch above each other, for a field of this width. Level 0 is the lowest row. */
export function cashflowLevels(
  moves: readonly Pick<CashflowMove, "id" | "day">[],
  count: number,
  width: number,
): Record<string, number> {
  const wide = WIDTHS.findLast((step) => step <= width) ?? WIDTHS[0];
  const near = APART / (wide / Math.max(1, count - 1));
  const placed: PlacedBill[] = [];
  const levels: Record<string, number> = {};
  for (const { id, day } of [...moves].sort((a, b) => a.day - b.day)) {
    let level = 0;
    while (placed.some((other) => other.level === level && Math.abs(other.day - day) < near)) level++;
    placed.push({ day, level });
    levels[id] = level;
  }
  return levels;
}
