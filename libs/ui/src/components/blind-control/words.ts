import { DEFAULT_LABELS } from "./labels.ts";
import type { BlindControlLabels } from "./labels.ts";
import type { BlindControlRootProps } from "./root-props.ts";
import type { BlindValues } from "./values.ts";
import { NEAR } from "./window.ts";

/** The blind in words, in the language of the page. */
export interface BlindWords {
  /** Words of the app, and ours for the rest. */
  labels(): BlindControlLabels;
  /** A share as a number of the language: "40%". */
  percent(value: number): string;
  /** A place in words: "40% open". */
  place(value: number): string;
  /** The line below the window: "40% open", "Going up". */
  status(): string;
}

/** What the words depend on. */
interface BlindWordsOptions {
  /** Where the blind is and where it goes. */
  values: BlindValues;
  /** Whether a hand is on it: then it says where, not that it moves. */
  isHeld: () => boolean;
  /** The language around the component. */
  near: string;
}

/** Writes numbers and states with the words of the app, or with ours. */
export function createBlindWords(props: BlindControlRootProps, options: BlindWordsOptions): BlindWords {
  const { isHeld, near, values } = options;
  const words: BlindWords = {
    labels: () => ({ ...DEFAULT_LABELS, ...props.labels }),
    percent: (value) =>
      value.toLocaleString(props.locale ?? near, { style: "percent", maximumFractionDigits: 0 }),
    place(value) {
      if (value < 0.005) return words.labels().closed;
      if (value > 0.995) return words.labels().open;
      return words.labels().level(words.percent(value));
    },
    status() {
      const [value, wanted] = [values.value(), values.wanted()];
      if (values.face() === "unanswered") return words.labels().unanswered;
      const isMoving = values.face() === "asked" && !isHeld() && Math.abs(wanted - value) > NEAR;
      if (!isMoving) return words.place(wanted);
      return wanted > value ? words.labels().opening : words.labels().closing;
    },
  };
  return words;
}
