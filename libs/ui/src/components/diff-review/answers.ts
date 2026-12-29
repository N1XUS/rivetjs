import type { DiffChange, DiffDecision, DiffDecisions, DiffPart } from "@rivetjs/cdk/diff-review";
import { untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import { readGiven, storeGiven } from "../../utils/given.ts";
import type { Given } from "../../utils/given.ts";

/** What a component of yours inside `DiffReview` can read and do. */
export interface DiffReviewState {
  /** All parts of the file, equal lines and changes. */
  parts: () => readonly DiffPart[];
  /** The answers so far, by the `id` of the change. */
  decisions: () => DiffDecisions;
  /** How many changes have no answer yet. */
  left: () => number;
  /** How many changes were kept so far. */
  kept: () => number;
  /** How many changes there are in all. */
  total: () => number;
  /** Answers one change; `undefined` takes the answer back. */
  decide: (id: string, decision: DiffDecision | undefined) => void;
  /** Gives the same answer to all that still wait. */
  decideRest: (decision: DiffDecision) => void;
  /** Takes the last answer back, as Ctrl+Z does. */
  takeBack: () => void;
}

/** The props that hold the answers and hear about new ones. */
export interface AnswerProps {
  /** The answers by the `id` of the change: a value, an accessor or a two-way Signal. */
  decisions?: Given<DiffDecisions>;
  /** The answers to start with when the component holds them. */
  defaultDecisions?: DiffDecisions;
  /** Called with all answers after one of them has changed. */
  onDecisionsChange?: (decisions: DiffDecisions) => void;
  /** Called for each change that got its answer, or lost it (`undefined`). */
  onDecide?: (change: DiffChange, decision: DiffDecision | undefined) => void;
}

/** One answer, or `undefined` for a change that waits. */
type Answer = readonly [id: string, decision: DiffDecision | undefined];

/** What the answers are made of. */
interface AnswerSources {
  /** The live props of the root, read when they are needed. */
  props: AnswerProps;
  /** The answers, as long as the app holds none. */
  own: Signal<DiffDecisions>;
  /** All parts of the file, for a component of yours. */
  parts: () => readonly DiffPart[];
  /** Only the changes among the parts. */
  changes: () => readonly DiffChange[];
}

/** Reads the answers from the app when it holds them, else ours. */
export const readDecisions = (props: AnswerProps, own: Signal<DiffDecisions>): DiffDecisions =>
  readGiven(props.decisions) ?? own();

/** The answers together with whether one can be taken back. */
interface Answers extends DiffReviewState {
  /** Tells whether somebody has answered here, so that Ctrl+Z has something to do. */
  canTakeBack: () => boolean;
}

/** Creates the ways to answer. They remember what was there before, one step for each change. */
export function createAnswers({ props, own, parts, changes }: AnswerSources): Answers {
  const history: Answer[] = [];
  /** Reads the answers so far, wherever they are held. */
  const decisions = (): DiffDecisions => readDecisions(props, own);
  /** Finds the changes that have no answer yet. */
  const waiting = (): DiffChange[] => changes().filter(({ id }) => !decisions()[id]);

  /** Stores new answers and tells the app, first about all and then about each one. */
  const setAll = (answers: readonly Answer[]): void =>
    untrack(() => {
      const next: Record<string, DiffDecision> = { ...decisions() };
      const changed = answers.filter(([id, decision]) => next[id] !== decision);
      if (!changed.length) return;
      for (const [id, decision] of changed) {
        if (decision) next[id] = decision;
        else delete next[id];
      }
      storeGiven(props.decisions, own, next);
      props.onDecisionsChange?.(next);
      for (const [id, decision] of changed) {
        const change = changes().find((each) => each.id === id);
        if (change) props.onDecide?.(change, decision);
      }
    });

  const answers: Answers = {
    parts,
    decisions,
    left: () => waiting().length,
    kept: () => changes().filter(({ id }) => decisions()[id] === "kept").length,
    total: () => changes().length,
    decide(id, decision) {
      history.push([id, untrack(decisions)[id]]);
      setAll([[id, decision]]);
    },
    decideRest(decision) {
      const rest = untrack(waiting);
      for (const { id } of rest) history.push([id, undefined]);
      setAll(rest.map(({ id }) => [id, decision]));
    },
    takeBack() {
      const last = history.pop();
      if (last) setAll([last]);
    },
    canTakeBack: () => history.length > 0,
  };
  return answers;
}
