import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { transactionRowVariants } from "../../../styles/src/components/transaction-row/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { useRow } from "./context.ts";

const SLOTS = transactionRowVariants();

/** Props of the part that opens below the line. */
export interface TransactionRowReceiptProps extends ElementProps<"div"> {
  /** Its direct children come one after the other. */
  children?: Content;
}

/** The receipt below the line. It is in the page while it is closed too. */
export const TransactionRowReceipt = (props: TransactionRowReceiptProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { title } = useRow("TransactionRow.Receipt");
  return (
    <div
      aria-label={title()}
      data-slot="transaction-row-more"
      role="group"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.more, local.class)}
      data-transaction-more=""
    >
      {local.children}
    </div>
  );
};

/** Props of one line of the receipt. */
export interface TransactionRowDetailProps extends ElementProps<"div"> {
  /** What it is: an article, a card, a date. */
  label: Content;
  /** Its price, its name, its day. */
  children?: Content;
}

/** One line of the receipt: what it is, and its price or name. */
export const TransactionRowDetail = (props: TransactionRowDetailProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "label"]);
  return (
    <div data-slot="transaction-row-detail" {...rest} class={composeSlotClassName(SLOTS.detail, local.class)}>
      <span class={SLOTS.label()}>{local.label}</span>
      <span class={SLOTS.value()}>{local.children}</span>
    </div>
  );
};

/** Props of the row of buttons below the receipt. */
export interface TransactionRowActionsProps extends PartProps<"div"> {}

/** Holds what can be done with the payment: split it, ask about it. */
export const TransactionRowActions = (props: TransactionRowActionsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div
      data-slot="transaction-row-actions"
      {...rest}
      class={composeSlotClassName(SLOTS.actions, local.class)}
    >
      {local.children}
    </div>
  );
};
