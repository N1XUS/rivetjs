import type { DiffChange, DiffDecision, DiffRow } from "@rivetjs/cdk/diff-review";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { DiffReviewState } from "./answers.ts";
import type { DiffReviewLabels } from "./labels.ts";

/** What the root shares with its parts, more than an app gets. */
export interface DiffReviewContextValue {
  /** The changes with their answers, and the ways to answer. */
  state: DiffReviewState;
  /** Name of the file, for the head of the review. */
  file: () => string | undefined;
  /** The rows on show by their keys, from top to bottom. */
  rows: () => ReadonlyMap<string, DiffRow>;
  /** Shows the folded lines of one part. */
  open: (id: string) => void;
  /** Answers a change and moves the focus to the next one that waits. */
  answer: (change: DiffChange, decision: DiffDecision, button: Element) => void;
  /** Looks up a text: the one of the app, or ours. */
  label: <K extends keyof DiffReviewLabels>(key: K) => DiffReviewLabels[K];
  /** The language that numbers are written in. */
  locale: string;
}

export const DiffReviewContext = createContext<DiffReviewContextValue | undefined>(undefined);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useReview = (part: string): DiffReviewContextValue => {
  const context = useContext(DiffReviewContext);
  if (!context) throw new Error(`${part} outside DiffReview`);
  return context;
};

/** The changes, their answers and the ways to answer, for a component of yours inside `DiffReview`. */
export const useDiffReview = (): DiffReviewState => useReview("useDiffReview()").state;
