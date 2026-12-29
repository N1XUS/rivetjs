import type { PromoAnswer } from "@rivetjs/cdk/promo-code";
import { batch, signal, untrack } from "@rivetjs/reactivity";

import { readGiven, writeGiven } from "../../utils/given.ts";
import type { Given } from "../../utils/given.ts";

/** The props that hold the code and what is known about it. */
export interface AnswerProps {
  /** The code the answer is about: a value, an accessor or a two-way Signal. */
  code?: Given<string>;
  /** The code to start with when the component holds it. */
  defaultCode?: string;
  /**
   * What is known about `code`. Change it when something else changed: a code that waited for one more product works now, or an
   * accepted one has ended.
   */
  answer?: Given<PromoAnswer | null>;
  /** The answer to start with when the component holds it. */
  defaultAnswer?: PromoAnswer | null;
}

/** The code and its answer in one place, with a way to change both. */
export interface AnswerState {
  /** The code the answer is about, for parts to read. */
  code: () => string;
  /** What is known about the code, for parts to read. */
  answer: () => PromoAnswer | null;
  /** Stores a new answer here and in the Signals of the app. */
  set: (code: string, answer: PromoAnswer | null) => void;
}

/** Creates the code and its answer, held by the app when it passes them and by the component otherwise. */
export function createAnswerState(props: AnswerProps): AnswerState {
  const ownCode = signal(untrack(() => props.defaultCode ?? ""));
  const ownAnswer = signal<PromoAnswer | null>(untrack(() => props.defaultAnswer ?? null));
  const state: AnswerState = {
    code: () => readGiven(props.code) ?? ownCode(),
    answer: () => (props.answer === undefined ? ownAnswer() : readGiven(props.answer)),
    set(code: string, answer: PromoAnswer | null): void {
      batch(() => {
        ownCode.set(code);
        ownAnswer.set(answer);
        writeGiven(props.code, code);
        writeGiven(props.answer, answer);
      });
    },
  };
  return state;
}
