import type { TransactionRowOptions } from "@rivetjs/cdk/transaction-row";
import { untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import { writeGiven } from "../../utils/given.ts";
import type { TransactionRowRootProps } from "./root.tsx";

/** Connects the behaviour to the props: stores what a press, a key or another row of the list has changed. */
export function createOptions(
  props: Pick<TransactionRowRootProps, "isOpen" | "onOpenChange">,
  isOpen: Signal<boolean>,
): TransactionRowOptions {
  const options: TransactionRowOptions = {
    onOpenChange(next) {
      isOpen.set(next);
      untrack(() => writeGiven(props.isOpen, next));
      props.onOpenChange?.(next);
    },
  };
  return options;
}
