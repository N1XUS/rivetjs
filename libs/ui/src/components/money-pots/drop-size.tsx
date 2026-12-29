import { signal, untrack } from "@rivetjs/reactivity";

import { readGiven, storeGiven } from "../../utils/given.ts";
import type { MoneyPotsOwnProps } from "./pots-props.ts";

/** Sizes of a drop when the app names none, in the smallest unit. */
const SIZES: readonly number[] = [2000, 5000, 10000];

/** How much one drop takes, and what there is to choose from. */
export interface DropSize {
  /** What there is to choose from, in the smallest unit. */
  sizes: () => readonly number[];
  /** What one drop takes now. */
  size: () => number;
  /** Chooses another size, and tells the app. */
  setSize: (amount: number) => void;
}

/** Creates the size of a drop, held by the app when it passes `amount` and by the component otherwise. */
export function createDropSize(props: MoneyPotsOwnProps): DropSize {
  /** Reads what the app offers, or ours. */
  const sizes = (): readonly number[] => props.amounts ?? SIZES;
  const own = signal(
    untrack(() => {
      const amounts = sizes();
      return props.defaultAmount ?? amounts[Math.floor((amounts.length - 1) / 2)] ?? 0;
    }),
  );
  /** Reads the size of the app, or ours. */
  const size = (): number => readGiven(props.amount) ?? own();
  const dropSize: DropSize = {
    sizes,
    size,
    setSize(amount) {
      if (untrack(size) === amount) return;
      untrack(() => storeGiven(props.amount, own, amount));
      props.onAmountChange?.(amount);
    },
  };
  return dropSize;
}
