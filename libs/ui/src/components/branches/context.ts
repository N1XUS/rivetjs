import type { BranchesController, BranchesView } from "@rivetjs/cdk/branches";
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { FooterActions } from "./footer-actions.ts";
import type { LabelOf } from "./labels.ts";
import type { BranchesCommitState, BranchesState } from "./types.ts";

/** What the root shares with its parts, more than an app gets. */
export interface BranchesContextValue {
  /** State and actions, which an app can use too. */
  state: BranchesState;
  /** The picture of the history: what stands where. */
  view: () => BranchesView;
  /** The motion of the graph, made when it is needed first. */
  attach: () => BranchesController | undefined;
  /** What stands in the header as the name of the repository. */
  repository: () => Content;
  /** Whether nothing can be asked for right now. */
  isDisabled: () => boolean;
  /** Looks up a text: the one of the app, or ours. */
  label: LabelOf;
  /** The language in which numbers are written. */
  locale: string;
  /** What the two buttons in the footer do right now. */
  buttons: FooterActions;
  /** Whether the app can make a branch from a commit. */
  hasBranch: () => boolean;
  /** Whether the app can take a step back at all. */
  hasUndo: () => boolean;
  /** Whether a row has been open: it keeps its actions, to close with them. */
  wasOpened: (id: string) => boolean;
}

export const BranchesContext = createContext<BranchesContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useGraph = (part: string): BranchesContextValue => {
  const context = useContext(BranchesContext);
  if (!context) throw new Error(`${part} outside Branches`);
  return context;
};

/** State and actions of the branches, for a component of yours inside. */
export const useBranches = (): BranchesState => useGraph("useBranches()").state;

/** The commit that the parts inside `Branches.Commit` belong to. */
export const CommitContext = createContext<BranchesCommitState | null>(null);

/** Gives a part its commit, and names the part when it stands outside of one. */
export const useCommit = (part: string): BranchesCommitState => {
  const commit = useContext(CommitContext);
  if (!commit) throw new Error(`${part} outside Branches.Commit`);
  return commit;
};

/** The commit of a row, for a component of yours inside `Branches.Commit`. */
export const useBranchesCommit = (): BranchesCommitState => useCommit("useBranchesCommit()");
