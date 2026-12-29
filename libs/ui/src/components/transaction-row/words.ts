import { formatMoney } from "@rivetjs/cdk/money";

import type { TransactionRowStatus } from "./context.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { TransactionRowLabels } from "./labels.ts";
import type { TransactionRowRootProps } from "./root.tsx";

/** The props that the words of a row are made of. */
type WordsProps = Pick<
  TransactionRowRootProps,
  "amount" | "currency" | "description" | "formatAmount" | "labels" | "locale" | "status" | "title"
>;

/** The words of one row, for the eye and for a screen reader. */
interface RowWords {
  /** The amount with its currency and its sign. */
  amount: () => string;
  /** The description, or the word of a status that needs one. */
  description: () => string;
  /** What a screen reader hears when the status is another one than at first. */
  announcement: () => string;
}

/** Writes the words of a row in the language of the app. */
export function createWords(
  props: WordsProps,
  nearestLocale: string,
  firstStatus: () => TransactionRowStatus | undefined,
): RowWords {
  /** Looks up a text: the one of the app, or ours. */
  const label = <K extends keyof TransactionRowLabels>(key: K): TransactionRowLabels[K] =>
    props.labels?.[key] ?? DEFAULT_LABELS[key];

  const words: RowWords = {
    amount: () =>
      props.formatAmount?.(props.amount) ??
      formatMoney(props.amount, {
        currency: props.currency ?? "USD",
        locale: props.locale ?? nearestLocale,
        signDisplay: "exceptZero",
      }),
    description() {
      const { status } = props;
      return status === "pending" || status === "failed" ? label(status) : (props.description ?? "");
    },
    announcement() {
      const { status } = props;
      if (status === undefined || status === firstStatus()) return "";
      return label("said")(props.title, words.amount(), label(status));
    },
  };
  return words;
}
