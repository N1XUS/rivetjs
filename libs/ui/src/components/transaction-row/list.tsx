import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { transactionRowVariants } from "../../../styles/src/components/transaction-row/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";

const SLOTS = transactionRowVariants();

/** Props of the list around the rows. */
export interface TransactionRowListProps extends PartProps<"ul"> {
  /** More than one receipt may be open. @default false */
  isMultiple?: boolean;
}

/** Holds the rows, and keeps one receipt open at a time. */
export const TransactionRowList = (props: TransactionRowListProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isMultiple"]);
  return (
    <ul
      // Without bullets Safari does not call it a list.
      role="list"
      data-slot="transaction-row-list"
      {...rest}
      class={composeSlotClassName(SLOTS.list, local.class)}
      data-multiple={local.isMultiple ? "" : undefined}
      data-transaction-list=""
    >
      {local.children}
    </ul>
  );
};
