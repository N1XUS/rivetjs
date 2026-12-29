/** The words of the component, to replace with those of your language. */
export interface AmountInputLabels {
  /** Name of the field for screen readers. */
  amount: string;
  /** On the button. `amount` is formatted, and empty as long as there is nothing to send. */
  send: (amount: string) => string;
  /** On the button after the last try failed. */
  retry: string;
  /** Said to a screen reader while the promise is open. */
  sending: string;
  /** Title of the result, also said to a screen reader. */
  sent: string;
  /** On the button that closes the result. */
  done: string;
  /** Stands before the balance, under the number and in the result. */
  balance: string;
  /** What a press on the balance does, for a screen reader. */
  useAll: string;
  /** Under the number when it is more than there is. `amount` is what is missing. */
  over: (amount: string) => string;
  /** Under the amount after `onSend` failed. */
  error: string | ((error: unknown) => string);
  /** Names the key that deletes one digit. */
  deleteKey: string;
  /** Names the key for the decimal sign. */
  decimalKey: string;
}

export const DEFAULT_LABELS: AmountInputLabels = {
  amount: "Amount",
  send: (amount) => (amount ? `Send ${amount}` : "Send"),
  retry: "Try again",
  sending: "Sending",
  sent: "Sent",
  done: "Done",
  balance: "Balance",
  useAll: "Use all of it",
  over: (amount) => `${amount} more than you have`,
  error: "It did not go through",
  deleteKey: "Delete",
  decimalKey: "Decimal point",
};
