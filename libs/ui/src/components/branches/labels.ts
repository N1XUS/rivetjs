/** The words of the branches. Each one that is missing stays English. */
export interface BranchesLabels {
  /** Names the graph for screen readers. @default "Commits" */
  graph: string;
  /** Stands before the name of the current branch. @default "on" */
  on: string;
  /** Names the button that takes the last step back. @default "Undo" */
  undo: string;
  /** Title of a commit with the state `"empty"` and no title. @default "Nothing committed yet" */
  empty: string;
  /** Second line of a commit with the state `"empty"`. @default "Your next commit goes here" */
  emptyDescription: string;
  /** On the button for a new branch in an open commit. @default "Branch from here" */
  branchHere: string;
  /** Names the button that copies the id. @default "Copy the id" */
  copyId: string;
  /** Said once the id is in the clipboard. @default "Copied" */
  copied: string;
  /** Names the button that puts a merged branch away. @default "Fold 3 commits of photos" */
  fold: (name: string, count: number) => string;
  /** Names the button that shows a merged branch again. @default "Unfold 3 commits of photos" */
  unfold: (name: string, count: number) => string;
  /** On the main branch: how many others are not merged. @default "2 branches not merged yet", "Everything is merged" */
  open: (count: number) => string;
  /** On another branch: how it stands to the main one. @default "2 ahead of main, 1 behind", "2 ahead of main", "1 behind main", "Same as main" */
  distance: (main: string, ahead: number, behind: number) => string;
  /** A merge waits for an answer. `reason` is the `description` of its commit. @default "2 files differ between photos and main" */
  stopped: (from: string, into: string, reason: string | undefined) => string;
  /** A target is chosen with the keys. @default "Merge photos into main? Enter merges, Escape cancels" */
  pick: (from: string, into: string) => string;
  /** On the button beside "Commit", on the main branch. @default "New branch" */
  newBranch: string;
  /** On the main button, on the main branch. @default "Commit" */
  commit: string;
  /** On the button beside "Merge into main", on another branch. @default "Catch up" */
  catchUp: string;
  /** On the main button, on another branch. @default "Merge into main" */
  merge: (main: string) => string;
  /** Gives up a merge that has stopped. @default "Cancel" */
  cancel: string;
  /** Goes on with a merge that has stopped. @default "Resolve" */
  resolve: string;
}

/** Looks up a text: the one of the app, or ours. */
export type LabelOf = <K extends keyof BranchesLabels>(key: K) => BranchesLabels[K];

/** Counts commits in words: "1 commit", "3 commits". */
const commitsOf = (count: number): string => (count === 1 ? "1 commit" : `${count} commits`);

export const DEFAULT_LABELS: BranchesLabels = {
  graph: "Commits",
  on: "on",
  undo: "Undo",
  empty: "Nothing committed yet",
  emptyDescription: "Your next commit goes here",
  branchHere: "Branch from here",
  copyId: "Copy the id",
  copied: "Copied",
  fold: (name, count) => `Fold ${commitsOf(count)} of ${name}`,
  unfold: (name, count) => `Unfold ${commitsOf(count)} of ${name}`,
  open(count) {
    if (!count) return "Everything is merged";
    return `${count} ${count === 1 ? "branch" : "branches"} not merged yet`;
  },
  distance(main, ahead, behind) {
    if (!ahead && !behind) return `Same as ${main}`;
    if (!behind) return `${ahead} ahead of ${main}`;
    return ahead ? `${ahead} ahead of ${main}, ${behind} behind` : `${behind} behind ${main}`;
  },
  stopped: (from, into, reason) =>
    reason ? `${reason} between ${from} and ${into}` : `Merging ${from} into ${into} has stopped`,
  pick: (from, into) => `Merge ${from} into ${into}? Enter merges, Escape cancels`,
  newBranch: "New branch",
  commit: "Commit",
  catchUp: "Catch up",
  merge: (main) => `Merge into ${main}`,
  cancel: "Cancel",
  resolve: "Resolve",
};
