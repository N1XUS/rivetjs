import { branchesDistance, canMergeBranches, stoppedMerge } from "@rivetjs/cdk/branches";
import type { BranchesPick, BranchesView } from "@rivetjs/cdk/branches";
import { untrack } from "@rivetjs/reactivity";

import type { ControlledState } from "./controlled.tsx";
import type { LabelOf } from "./labels.ts";
import type { Picture } from "./picture.tsx";
import type { BranchesRootProps } from "./root.tsx";
import type { BranchesState } from "./types.ts";

/** Where the state comes from: the app, the picture, and what we hold. */
interface StateSources {
  /** The live props of the root, read at the moment they are needed. */
  props: BranchesRootProps;
  /** The picture that is shown, and its motion. */
  picture: Picture;
  /** Names of the merged branches that are put away. */
  folded: ControlledState<readonly string[]>;
  /** The commit that is open, by id. */
  opened: ControlledState<string | null>;
  /** The merge that is being chosen with the keys. */
  picked: () => BranchesPick | null;
  /** Looks up a text: the one of the app, or ours. */
  label: LabelOf;
}

/** Creates the state and the actions, which only ask: the app does the work. */
export function createState({ props, picture, folded, opened, picked, label }: StateSources): BranchesState {
  const { attach, view } = picture;
  const distance = createDistance(view);

  /** Asks the app for something, unless it is disabled. The list may scroll to what comes. */
  const ask = (run: () => void): void => {
    if (untrack(() => props.isDisabled)) return;
    attach()?.follow();
    run();
  };
  /** Id of the merge that waits, for the app. */
  const stoppedId = (): string => untrack(state.stopped)?.id ?? "";

  const state: BranchesState = {
    current: () => view().current,
    main: () => view().main,
    branches: () => [...view().lines.values()],
    ahead: () => distance().ahead,
    behind: () => distance().behind,
    status: () => statusText(state, view(), picked(), label),
    stopped: () => stoppedMerge(view()),
    opened: opened.value,
    folded: folded.value,
    canUndo: () => !!props.onUndo && props.canUndo !== false,
    canMerge: (from, into) => canMergeBranches(view(), from, into),
    open(id) {
      if (untrack(opened.value) === id) return;
      opened.set(id);
      props.onOpenedChange?.(id);
    },
    fold(name, isFolded) {
      const names = untrack(folded.value);
      if (names.includes(name) === isFolded) return;
      const next = isFolded ? [...names, name] : names.filter((each) => each !== name);
      folded.set(next);
      props.onFoldedChange?.(next);
    },
    switchTo(name) {
      const isAnswer = attach()?.pick(name);
      if (isAnswer || name === untrack(() => props.current)) return;
      ask(() => props.onSwitch?.(name));
    },
    merge: (from, into) => ask(() => props.onMerge?.(from, into)),
    startMerge: (name) => attach()?.startMerge(name),
    branchFrom: (id) => ask(() => props.onBranch?.(id)),
    commit: () => ask(() => props.onCommit?.()),
    catchUp: () => ask(() => props.onCatchUp?.(untrack(view).current)),
    cancel: () => ask(() => props.onCancelMerge?.(stoppedId())),
    resolve: () => ask(() => props.onResolveMerge?.(stoppedId())),
    undo: () => ask(() => props.onUndo?.()),
  };
  return state;
}

/** How far two branches are apart, in commits. */
interface Distance {
  /** Commits that only the current branch has. */
  ahead: number;
  /** Commits that only the main branch has. */
  behind: number;
}

/** Counts how far the current branch is from the main one, once for every picture. */
function createDistance(view: () => BranchesView): () => Distance {
  let measured: BranchesView | undefined;
  let distance: Distance = { ahead: 0, behind: 0 };
  return () => {
    const now = view();
    if (measured !== now) {
      measured = now;
      distance = branchesDistance(now, now.current, now.main);
    }
    return distance;
  };
}

/** Picks the line at the bottom: a merge being chosen, one that waits, or how the branch stands. */
function statusText(
  state: BranchesState,
  view: BranchesView,
  pick: BranchesPick | null,
  label: LabelOf,
): string {
  if (pick) return label("pick")(pick.from, pick.into);
  const stopped = state.stopped();
  if (stopped) {
    const from = view.commits.get(stopped.parents[1]!)?.branch ?? "";
    return label("stopped")(from, stopped.branch, stopped.description);
  }
  if (view.current !== view.main) return label("distance")(view.main, state.ahead(), state.behind());
  const others = state.branches().filter((line) => line.name !== view.main);
  return label("open")(others.filter((line) => line.mergedBy === undefined).length);
}
