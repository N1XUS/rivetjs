import { isInView, reducesMotion } from "../gestures/index.tsx";
import { createRowMotion } from "./counts-motion.ts";
import { readRow } from "./counts-row.ts";
import type { RowPicture } from "./counts-row.ts";

/** Moves a row of reactions when its numbers change. Call `note` and `go` around the change. */
export interface ReactionCounts {
  /** Remembers the row, right before the app writes another choice or other numbers. */
  note(): void;
  /** Starts to move, right after the change and before the next picture. */
  go(): void;
  /** Puts everything to its place at once, and forgets a remembered row. */
  end(): void;
}

/** A row of reactions with their numbers, when several people react: what changes in it moves. */
export function reactionCounts(find: () => HTMLElement | null | undefined): ReactionCounts {
  const motion = createRowMotion();
  let before: RowPicture | undefined;
  let isNoted = false;

  const counts: ReactionCounts = {
    note() {
      if (isNoted) return;
      isNoted = true;
      const row = find();
      before = row?.isConnected && !reducesMotion() && isInView(row) ? readRow(row) : undefined;
    },
    go() {
      if (!isNoted) return;
      const last = before;
      before = undefined;
      isNoted = false;
      motion.end();
      const row = find();
      if (!row?.isConnected) {
        if (last?.parent.isConnected) motion.leave(last);
        return;
      }
      if (reducesMotion() || typeof row.animate !== "function" || !isInView(row)) return;
      const now = readRow(row);
      if (last) motion.change(last, now);
      else motion.enter(now);
    },
    end() {
      isNoted = false;
      before = undefined;
      motion.end();
    },
  };
  return counts;
}
