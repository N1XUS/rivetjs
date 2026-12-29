import { moveFocus } from "../gestures/index.tsx";
import type { Highlight } from "./highlight.ts";
import { canMergeBranches } from "./history.ts";
import { nameOf } from "./scene.ts";
import type { Scene } from "./scene.ts";
import type { BranchesOptions, BranchesPick } from "./types.ts";

/** Which merges are possible, and one that is chosen by keys or presses in place of a drag. */
export interface Merging {
  /** The merge somebody is choosing, if they are. */
  readonly picked: BranchesPick | undefined;
  /** Names that a branch can be merged into, from the top down. */
  goalsOf: (from: string) => string[];
  /** Asks the app for a merge. */
  merge: (from: string, into: string) => void;
  /** Begins to choose, with the main branch first. */
  start: (from: string) => void;
  /** Goes to the next goal, or with `-1` to the one before. */
  move: (by: 1 | -1) => void;
  /** Takes a name as the answer. Tells whether somebody was choosing. */
  choose: (name: string) => boolean;
  /** Stops to choose, without a merge. */
  stop: () => void;
  /** Stops when the picked merge has become impossible. */
  check: () => void;
}

/** Creates the merges of a graph. `onAsk` runs before the app is asked for one. */
export function createMerging(
  scene: Scene,
  options: BranchesOptions,
  highlight: Highlight,
  onAsk: () => void,
): Merging {
  let picked: BranchesPick | undefined;

  /** Tells whether the app would take this merge now. */
  const isPossible = (from: string, into: string): boolean =>
    !options.isDisabled && !!options.onMerge && canMergeBranches(scene.view, from, into);

  /** Shows a merge as the one that is chosen, and tells the app. */
  function pick(next: BranchesPick): void {
    picked = next;
    highlight.showMerge(next.from, next.into);
    options.onPick?.(next);
  }

  const merging: Merging = {
    get picked() {
      return picked;
    },
    goalsOf: (from) =>
      [...scene.view.rows.values()].flatMap((row) => row.names).filter((name) => isPossible(from, name)),
    merge(from, into) {
      onAsk();
      options.onMerge?.(from, into);
    },
    start(from) {
      const goals = merging.goalsOf(from);
      if (!goals.length) return;
      const { main } = scene.view;
      pick({ from, into: goals.includes(main) ? main : goals[0]! });
      moveFocus(nameOf(scene, from)?.element);
    },
    move(by) {
      if (!picked) return;
      const { from, into } = picked;
      const goals = merging.goalsOf(from);
      // The app has switched it off in between.
      if (!goals.length) return merging.stop();
      pick({ from, into: goals[(goals.indexOf(into) + by + goals.length) % goals.length]! });
    },
    choose(name) {
      if (!picked) return false;
      const { from } = picked;
      // A name that cannot be merged into leaves the choice open.
      if (name !== from && !isPossible(from, name)) return true;
      merging.stop();
      if (name !== from) merging.merge(from, name);
      return true;
    },
    stop() {
      if (!picked) return;
      const { from } = picked;
      picked = undefined;
      highlight.showMerge(from, undefined);
      highlight.lookAt(undefined);
      options.onPick?.(null);
    },
    check() {
      if (picked && !isPossible(picked.from, picked.into)) merging.stop();
    },
  };
  return merging;
}
