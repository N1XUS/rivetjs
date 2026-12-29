import type { CopyStatus } from "@rivetjs/cdk/clipboard";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { PaymentCardDetails, PaymentCardField, PaymentCardReveal } from "./card-props.ts";
import type { PaymentCardWords } from "./labels.ts";

/** What a function child of a part gets, and `usePaymentCard()`. */
export interface PaymentCardState {
  /** It shows its back, or is on its way there. */
  isBack: () => boolean;
  /** How far the details on the back are. */
  reveal: () => PaymentCardReveal;
  /** `null` until the app has handed them over, and again when the card has turned back. */
  details: () => PaymentCardDetails | null;
  /** Whether nobody can pay with it right now. */
  isFrozen: () => boolean;
  /** The app is asked to freeze or unfreeze it. */
  isBusy: () => boolean;
  /** For a moment after something was copied or did not work, else empty. */
  message: () => string;
  /** To its back or its front; without an argument to the other side. */
  turn: (isBack?: boolean) => void;
  /** Freezes it, or unfreezes it. */
  freeze: () => void;
  /** Copies a detail and says so. The number and the code only while they are shown. */
  copy: (field: PaymentCardField) => void;
}

/** A press on a detail: one of the card, or one of the app. */
export interface DetailPress {
  /** The button that was pressed. */
  button: HTMLElement;
  /** Tells the detail from others: its field, or the name an app gave it. */
  key: string;
  /** Its name, for the message. */
  name: string;
  /** What a detail of the app copies. Missing for a field of the card. */
  value?: string;
}

/** What the root shares with its parts, more than an app gets. */
export interface PaymentCardContextValue {
  /** What an app gets, too. */
  card: PaymentCardState;
  /** Finds a word by its name. */
  words: PaymentCardWords;
  /** The name of the card. */
  label: () => string;
  /** The end of the number, which everybody may see. */
  last4: () => string;
  /** The month in which the card ends, as it is printed. */
  expiry: () => string;
  /** Address of the picture, if there is any. */
  art: () => string | undefined;
  /** What stands under the card: a message, that it is frozen, or the note. */
  note: () => string;
  /** What a screen reader says for a moment. */
  said: () => string;
  /** The number with dots in place of what nobody may see. */
  mask: () => string;
  /** Dots in place of the code. */
  hiddenCode: () => string;
  /** The text of a detail, empty while it is a secret. */
  valueOf: (field: PaymentCardField) => string;
  /** How the last copy of a detail went, for a moment. */
  statusOf: (key: string) => CopyStatus | undefined;
  /** Copies what a detail stands for, or asks for the details again. */
  press: (press: DetailPress) => void;
  /** Hands an event on the stage to the behavior, and attaches it before when nobody has. */
  pressStage: (event: MouseEvent | PointerEvent) => void;
  /** Attaches the behavior, to draw the frost of a card that came frozen. */
  wake: () => void;
  /** Whether there is something to freeze. */
  isFreezable: boolean;
  /** Whether it came frozen from the server. */
  wasFrozen: boolean;
}

export const PaymentCardContext = createContext<PaymentCardContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useCard = (part: string): PaymentCardContextValue => {
  const context = useContext(PaymentCardContext);
  if (!context) throw new Error(`${part} outside PaymentCard`);
  return context;
};

/** The state of the card and what can be done with it, for a component of yours inside. */
export const usePaymentCard = (): PaymentCardState => useCard("usePaymentCard").card;
