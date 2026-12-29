import { decimalSign } from "@rivetjs/cdk/money";
import type { PromoCodeOptions, PromoState } from "@rivetjs/cdk/promo-code";
import type { Signal } from "@rivetjs/reactivity";

import type { AnswerState } from "./answer-state.ts";
import type { PromoCodeContextValue, PromoNote } from "./context.ts";
import type { PromoCodeRootProps } from "./root.tsx";

/** What the root holds and the controller reads or writes. */
interface ControllerSources {
  /** The live props of the root, read at the moment they are needed. */
  props: Pick<
    PromoCodeRootProps,
    "isDisabled" | "isSilent" | "normalize" | "onApply" | "onRemove" | "onStateChange"
  >;
  /** The code and its answer, wherever they are held. */
  answers: AnswerState;
  /** Where the pill stands, for the parts to read. */
  state: Signal<PromoState>;
  /** The reason under the field, for the parts to read. */
  note: Signal<PromoNote>;
  /** The code of the last question, for the offers to read. */
  asked: Signal<string>;
  /** Looks up a text in the labels of the root. */
  label: PromoCodeContextValue["label"];
  /** Writes an amount in the currency of the root. */
  money: PromoCodeContextValue["money"];
  /** The language that numbers and amounts are written in. */
  locale: () => string;
}

/** Connects the controller to the props and signals of the root. Getters keep a live prop live. */
export function createControllerOptions(sources: ControllerSources): PromoCodeOptions {
  const { props, answers, state, note, asked, label, money, locale } = sources;

  /** Finds the text for a failure, which an app may build from the error. */
  const failure = (key: "failed" | "removeFailed", error: unknown): string => {
    const text = label(key);
    return typeof text === "function" ? text(error) : text;
  };

  const options: PromoCodeOptions = {
    isListening: false,
    get answer() {
      return answers.answer();
    },
    get normalize() {
      return props.normalize;
    },
    get decimal() {
      return decimalSign(locale());
    },
    get isSilent() {
      return props.isSilent;
    },
    get isDisabled() {
      return props.isDisabled;
    },
    get checkingText() {
      return label("checking");
    },
    get removedText() {
      return label("removed");
    },
    acceptedText: (code, amount) => label("accepted")(code, amount),
    failedText: (error) => failure("failed", error),
    removeFailedText: (error) => failure("removeFailed", error),
    formatAmount: (amount) => money(-amount),
    onApply(code) {
      asked.set(code);
      return props.onApply(code);
    },
    onRemove: (code) => props.onRemove?.(code),
    onStateChange(next) {
      state.set(next);
      props.onStateChange?.(next);
    },
    onNote: (kind, reason) => note.set({ kind, reason }),
    onAnswer: answers.set,
  };
  return options;
}
