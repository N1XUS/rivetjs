import type { Pair } from "../gestures/index.tsx";
import type { RunOptions } from "./handles.ts";
import type { Uses } from "./modules.ts";
import { goalValue } from "./range-state.ts";

/** How the handles run to a range that was set at once, and to a price that was typed. */
export const RUN = { stiffness: 170, damping: 26 };
export const TYPED = { stiffness: 230, damping: 28 };

/** Which of two fields show their price at once, instead of the steps on the way. */
type Exact = readonly [boolean, boolean];

/** The ways to change the range. All input goes through these. */
export function createMoves(uses: Uses<"state" | "space" | "handles" | "words" | "options">) {
  const { handles, options, space, state, words } = uses;
  /** The range the app was told last with `onChangeEnd`. */
  let reported = state.goal;

  const moves = {
    /** Sets where the handles go, writes it everywhere and tells the app. */
    setGoal(from: number, to: number): void {
      if (from === state.goal[0] && to === state.goal[1]) return;
      state.goal = [from, to];
      words.writeAll();
      options.onChange?.(goalValue(state));
    },

    /** Lets the handles run. `change` sets the goal: meanwhile everything shows where they stand. */
    leave(change: () => void, how: RunOptions): void {
      state.isLeaving = true;
      change();
      handles.run(how);
      state.isLeaving = false;
    },

    /** Tells the app that the range is final, if it is another one than before. */
    finish(): void {
      if (reported[0] === state.goal[0] && reported[1] === state.goal[1]) return;
      reported = state.goal;
      words.speak();
      options.onChangeEnd?.(goalValue(state));
    },

    /** Goes to another range after a key, a word or a tap. */
    go([from, to]: Pair, how: RunOptions, isExact: Exact = [false, false]): void {
      state.isExact = [...isExact];
      // Before anything is written: once for the whole way.
      if (!handles.ends.isMoving) space.measure();
      moves.leave(() => moves.setGoal(from, to), how);
      moves.finish();
    },

    /** Goes to a range that somebody else set, without telling the app. */
    show(goal: Pair): void {
      if (!handles.ends.isMoving) space.measure();
      state.goal = reported = goal;
      state.isExact = [false, false];
      moves.leave(words.writeAll, RUN);
    },
  };
  return moves;
}

/** What `createMoves` gives back, for fingers, keys and fields. */
export type Moves = ReturnType<typeof createMoves>;
