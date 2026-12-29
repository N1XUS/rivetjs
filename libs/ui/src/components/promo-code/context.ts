import type { PromoAnswer, PromoCodeController, PromoNoteKind, PromoState } from "@rivetjs/cdk/promo-code";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { PromoCodeLabels } from "./labels.ts";

/** What a component of yours inside `PromoCode` can read and do. */
export interface PromoCodeControls {
  /** Where the pill stands: idle, editing, checking or accepted. */
  state: () => PromoState;
  /** The code the answer is about, empty without one. */
  code: () => string;
  /** What is known about the code, `null` when nobody asked. */
  answer: () => PromoAnswer | null;
  /** Opens the pill and focuses the field. Call it while handling a press, or a phone shows no keyboard. */
  open: () => void;
  /** Asks about `code`, or about what is in the field. */
  apply: (code?: string) => void;
  /** Takes the accepted code away and closes the pill. */
  remove: () => void;
}

/** The reason that stands under the field. */
export interface PromoNote {
  /** Why there is a reason, `null` without one. */
  kind: PromoNoteKind | null;
  /** The words of the reason, empty without one. */
  reason: string;
}

/** What the root shares with its parts, more than an app gets. */
export interface PromoCodeContextValue extends PromoCodeControls {
  /** The behaviour, attached when somebody asks for it first. */
  controller: () => PromoCodeController | undefined;
  /** Looks up a text: the one of the app, or ours. */
  label: <K extends keyof PromoCodeLabels>(key: K) => PromoCodeLabels[K];
  /** Writes an amount in the currency and language of the root. */
  money: (amount: number) => string;
  /** The reason under the field, for the note to draw. */
  note: () => PromoNote;
  /** Id of the note, which describes the field to screen readers. */
  noteId: string;
  /** The code of the last question, answered or not. */
  asked: () => string;
  /** Makes a code of a text, the way the root does. */
  normalize: (code: string) => string;
  /** Name of the field in a form around it. */
  name: () => string | undefined;
  /** The longest code somebody can type. */
  maxLength: () => number;
  /** Whether people are kept from using the promo code. */
  isDisabled: () => boolean;
}

export const PromoCodeContext = createContext<PromoCodeContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const usePromoContext = (part: string): PromoCodeContextValue => {
  const context = useContext(PromoCodeContext);
  if (!context) throw new Error(`${part} outside PromoCode`);
  return context;
};

/** The code, its answer and what can be done with it, for a component of yours inside `PromoCode`. */
export const usePromoCode = (): PromoCodeControls => usePromoContext("usePromoCode");
