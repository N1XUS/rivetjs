import type { BranchesCommit, BranchesLine } from "@rivetjs/cdk/branches";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { ElementProps } from "../../utils/part-props.ts";
import type { ButtonRootProps } from "../button/button.tsx";

/** Props of our Button, with a class as plain text. */
export type ButtonProps = Omit<ButtonRootProps, "class"> & Pick<ElementProps<"button">, "class">;

/** What `useBranches()` gives a component of yours inside: the state, and everything that can be asked for. */
export interface BranchesState {
  /** Name of the branch somebody is on. */
  current: () => string;
  /** Name of the branch the others are compared with. */
  main: () => string;
  /** All of them, with colour, last commit, the merge they went into, and how many commits they have. */
  branches: () => readonly BranchesLine[];
  /** Commits of the current branch that the main one does not have. */
  ahead: () => number;
  /** Commits of the main branch that the current one does not have. */
  behind: () => number;
  /** The line at the bottom as text. */
  status: () => string;
  /** The merge that waits for an answer, if there is one. */
  stopped: () => BranchesCommit | undefined;
  /** The commit that is open, by id. */
  opened: () => string | null;
  /** Names of the merged branches that are put away. */
  folded: () => readonly string[];
  /** Whether the app can take the last step back. */
  canUndo: () => boolean;
  /** Whether `from` has something that `into` does not. */
  canMerge: (from: string, into: string) => boolean;
  /** Shows the actions of a commit, or closes the open one with `null`. */
  open: (id: string | null) => void;
  /** Puts the commits of a merged branch away, or shows them again. */
  fold: (name: string, isFolded: boolean) => void;
  /** Asks the app for another branch, or answers `startMerge`. */
  switchTo: (name: string) => void;
  /** Asks the app to merge one branch into another. */
  merge: (from: string, into: string) => void;
  /** Merging without a drag: the arrows go through the names, and the next name that is pressed is the one it goes into. */
  startMerge: (name: string) => void;
  /** Asks the app for a new branch from this commit. */
  branchFrom: (id: string) => void;
  /** Asks the app for a commit on the current branch. */
  commit: () => void;
  /** Asks the app to bring the current branch up to date with the main one. */
  catchUp: () => void;
  /** Gives up the merge that has stopped. */
  cancel: () => void;
  /** Lets the merge that has stopped go on. */
  resolve: () => void;
  /** Asks the app to take the last step back. */
  undo: () => void;
}

/** What `useBranchesCommit()` gives, and `Branches.Commit` and `Branches.Text` their function child. */
export interface BranchesCommitState {
  /** The commit as the app has it now. */
  commit: () => BranchesCommit;
  /** The title that is shown: that of `labels` for an empty branch. */
  title: () => string;
  /** The second line that is shown: that of `labels` for an empty branch. */
  description: () => string;
  /** Colour of the branch the commit was made on. */
  color: () => string;
  /** Whether the current branch ends here. */
  isCurrent: () => boolean;
  /** Whether the row shows its actions. */
  isOpen: () => boolean;
  /** Names of the branches that end here. */
  names: () => readonly string[];
  /** Opens the row, or closes it when it is open. */
  toggle: () => void;
  /** Draws what we would, to put something beside it. */
  defaultChildren: () => Content;
}

/** What the function child of `Branches.Name` gets. */
export interface BranchesNameState {
  /** Name of the branch, as the app wrote it. */
  name: string;
  /** Colour of the branch, for a mark of yours. */
  color: () => string;
  /** Whether somebody is on this branch. */
  isCurrent: () => boolean;
  /** Draws our icon and the name. */
  defaultChildren: () => Content;
}

/** Something at the end of a row: the name of a branch, or the button that puts a merged one away. */
export interface BranchesEnd {
  /** Which of the two it is: `Branches.Name` or `Branches.Fold`. */
  type: "name" | "fold";
  /** Name of the branch it stands for. */
  branch: string;
}
