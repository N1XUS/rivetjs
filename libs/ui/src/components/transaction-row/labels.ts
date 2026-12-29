/** The words of the component, to replace with those of your language. */
export interface TransactionRowLabels {
  /** Stands in place of the description, and is read out, while the payment is on its way. */
  pending: string;
  /** Read out when it went through. The description comes back. */
  settled: string;
  /** Stands in place of the description, and is read out, when it did not. */
  failed: string;
  /** Read out when the status changes. `status` is one of the words above. */
  said: (title: string, amount: string, status: string) => string;
}

export const DEFAULT_LABELS: TransactionRowLabels = {
  pending: "Paying",
  settled: "Paid",
  failed: "Declined",
  said: (title, amount, status) => `${title}, ${amount}: ${status}`,
};
