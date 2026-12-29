/** The words of the component, to replace with those of your language. */
export interface PromoCodeLabels {
  /** On the closed pill, and the name of the field. */
  add: string;
  /** In the open field, as long as it is empty. */
  placeholder: string;
  /** Names the button that asks about the code. */
  apply: string;
  /** Names the button that takes the code away. */
  remove: string;
  /** The words on an `Offer` without children. */
  offer: (code: string) => string;
  /** Announced to screen readers while a code is checked. */
  checking: string;
  /** Announced for an accepted code. `amount` is formatted, and empty when the answer has none. */
  accepted: (code: string, amount: string) => string;
  /** Announced to screen readers after the code was taken away. */
  removed: string;
  /** Shown under the field when `onApply` brought no answer. */
  failed: string | ((error: unknown) => string);
  /** Shown under the field when `onRemove` failed and the code came back. */
  removeFailed: string | ((error: unknown) => string);
}

export const DEFAULT_LABELS: PromoCodeLabels = {
  add: "Add a promo code",
  placeholder: "Code",
  apply: "Apply",
  remove: "Remove the code",
  offer: (code) => `Use ${code}`,
  checking: "Checking the code",
  accepted: (code, amount) => (amount ? `${code} accepted, ${amount} less` : `${code} accepted`),
  removed: "Code removed",
  failed: "No connection. Your code is kept, try again.",
  removeFailed: "The code could not be removed. Try again.",
};
