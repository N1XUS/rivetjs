/** The words of a card. An app gives its own ones for another language. */
export interface PaymentCardLabels {
  /** Turns the card to its details. */
  details: string;
  /** Turns the card back to its front. */
  front: string;
  /** Asks the app to freeze the card. */
  freeze: string;
  /** Asks the app to let the card work again. */
  unfreeze: string;
  /** Under the card while it is frozen. */
  frozen: string;
  /** Said to a screen reader when it works again. */
  unfrozen: string;
  /** Names the long number on the back. */
  number: string;
  /** Names the person the card belongs to. */
  holder: string;
  /** Names the month in which the card ends. */
  expiry: string;
  /** Names the short code beside the signature. */
  code: string;
  /** Name of a button that copies, for a screen reader. */
  copy: (what: string, value: string) => string;
  /** Says that something has been copied. */
  copied: (what: string) => string;
  /** Says that the browser did not let us copy. */
  notCopied: string;
  /** For a screen reader, when the details have come. */
  revealed: string;
  /** In place of the number when `onReveal` was rejected. A press asks again. */
  notRevealed: string;
  /** Says that the app could not freeze the card. */
  notFrozen: string;
  /** Says that the app could not unfreeze the card. */
  notUnfrozen: string;
}

const LABELS: PaymentCardLabels = {
  details: "Details",
  front: "Front",
  freeze: "Freeze",
  unfreeze: "Unfreeze",
  frozen: "Frozen. Nobody can pay with it.",
  unfrozen: "Card is active",
  number: "Card number",
  holder: "Name",
  expiry: "Valid to",
  code: "Code",
  copy: (what, value) => `Copy ${what.toLowerCase()}, ${value}`,
  copied: (what) => `${what} copied`,
  notCopied: "Couldn’t copy. Try again.",
  revealed: "Card details shown",
  notRevealed: "No details. Try again",
  notFrozen: "Couldn’t freeze the card. Try again.",
  notUnfrozen: "Couldn’t unfreeze the card. Try again.",
};

/** Finds a word by its name: that of the app, or ours. */
export type PaymentCardWords = <Key extends keyof PaymentCardLabels>(key: Key) => PaymentCardLabels[Key];

/** Creates the lookup for the words. It reads the `labels` prop anew each time, so a change of the language is seen. */
export const createWords =
  (given: () => Partial<PaymentCardLabels> | undefined): PaymentCardWords =>
  (key) =>
    given()?.[key] ?? LABELS[key];
