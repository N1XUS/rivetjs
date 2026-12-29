import type { AmountInputController, AmountInputState } from "@rivetjs/cdk/amount-input";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { AmountState } from "./amount-state.ts";
import type { AmountInputLabels } from "./labels.ts";

/** What `useAmountInput()` gives a component of yours inside `AmountInput`. */
export interface AmountInputControls {
  /** The amount as a number of the smallest unit. */
  value: () => number;
  /** The amount as it stands on the page: `"€12.50"`. */
  text: () => string;
  /** Where the amount stands: idle, sending or sent. */
  state: () => AmountInputState;
  /** The words after `onSend` failed, else empty. */
  error: () => string;
  /** What is left, in the smallest unit. */
  balance: () => number | undefined;
  /** Whether the amount is more than there is. */
  isOver: () => boolean;
  /** Whether nothing or only zeros are typed. */
  isEmpty: () => boolean;
  /** Presses a key: `"0"` to `"9"`, `"."`, `"back"`, or several digits. */
  type: (key: string) => void;
  /** Takes a whole amount, as if somebody had typed it. */
  take: (amount: number) => void;
  /** Sends the amount, like a press on the button. */
  send: () => void;
  /** Closes the result, ready for the next amount. */
  close: () => void;
}

/** What the server draws before any script runs. From the first press on, the controller writes these parts. */
export interface FirstLook {
  /** The number with its currency, as it stands in the first picture. */
  shown: string;
  /** What stands in the text field in the first picture. */
  typed: string;
  /** Whether the amount to start with is nothing. */
  isEmpty: boolean;
  /** Whether the amount to start with is more than there is. */
  isOver: boolean;
  /** Whether the amount to start with can be sent. */
  isReady: boolean;
}

/** What the root shares with its parts, more than an app gets. */
export interface AmountInputContextValue extends AmountInputControls, AmountState {
  /** The behaviour, attached when somebody asks for it first. */
  controller: () => AmountInputController | undefined;
  /** Looks up a text: the one of the app, or ours. */
  label: <K extends keyof AmountInputLabels>(key: K) => AmountInputLabels[K];
  /** Id of the note, which describes the field to screen readers. */
  noteId: string;
  /** Name of the field in a form around it. */
  name: () => string | undefined;
  /** Whether people are kept from typing and sending. */
  isDisabled: () => boolean;
  /** Whether the keypad of the component is used for typing. */
  hasKeypad: () => boolean;
  /** Whether the app can send, so that there is a button. */
  canSend: () => boolean;
  /** The words when it is more than there is, else empty. */
  overText: () => string;
  /** The amount of the result, also while it closes. */
  sent: () => string;
  /** What the server draws, for the parts the controller writes later. */
  first: FirstLook;
  /** Whether a part of ours is in the children, which makes them the whole layout. */
  hasParts: boolean;
}

export const AmountInputContext = createContext<AmountInputContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useAmount = (part: string): AmountInputContextValue => {
  const context = useContext(AmountInputContext);
  if (!context) throw new Error(`${part} outside AmountInput`);
  return context;
};

/** The same for a part that makes the children a layout of their own. */
export const useLayoutPart = (part: string): AmountInputContextValue => {
  const context = useAmount(part);
  context.hasParts = true;
  return context;
};

/** The amount and what can be done with it, for a component of yours inside. */
export const useAmountInput = (): AmountInputControls => useAmount("useAmountInput");
