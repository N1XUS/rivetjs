import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { transactionRowVariants } from "../../../styles/src/components/transaction-row/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { TextSwapRoot } from "../text-swap/index.ts";
import { useRow } from "./context.ts";
import { TransactionRowThumb } from "./thumb.tsx";

const SLOTS = transactionRowVariants();

/** Props of the line in the list, a button, a link or neither. */
export interface TransactionRowHeadProps extends PartProps<"div"> {
  /** No buttons or links in it when the row opens or is a link. @default Thumb, Name and Amount */
  children?: Content;
}

/** The line in the list: the button that opens the receipt, a link with `href`, else plain. */
export const TransactionRowHead = (props: TransactionRowHeadProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick"]);
  const { attach, href, isExpandable, isFirstOpen } = useRow("TransactionRow.Head");
  /** What stands in it, whichever element it is. */
  const face = (): Content =>
    local.children ?? (
      <>
        <TransactionRowThumb />
        <TransactionRowName />
        <TransactionRowAmount />
      </>
    );
  if (isExpandable)
    return (
      <button
        type="button"
        data-slot="transaction-row-head"
        {...(rest as object)}
        aria-expanded={isFirstOpen ? "true" : "false"}
        class={composeSlotClassName(SLOTS.head, local.class)}
        data-transaction-head=""
        onClick={(event) => {
          if (appFirst(local.onClick, event)) attach()?.press(event);
        }}
      >
        {face()}
      </button>
    );
  if (untrack(href) !== undefined)
    return (
      <a
        data-slot="transaction-row-head"
        {...(rest as object)}
        class={composeSlotClassName(SLOTS.head, local.class)}
        href={href()}
        onClick={(event) => void appFirst(local.onClick, event)}
      >
        {face()}
      </a>
    );
  return (
    <div
      data-slot="transaction-row-head"
      {...(rest as object)}
      class={composeSlotClassName(SLOTS.head, local.class)}
      onClick={(event) => void appFirst(local.onClick, event)}
    >
      {face()}
    </div>
  );
};

/** Props of the words beside the picture. */
export interface TransactionRowNameProps extends ElementProps<"span"> {
  /** What stands there, in your order. @default Title and Description */
  children?: Content;
}

/** The words beside the picture. They move as one piece. */
export const TransactionRowName = (props: TransactionRowNameProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <span
      data-slot="transaction-row-name"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.name, local.class)}
      data-transaction-name=""
    >
      {local.children ?? (
        <>
          <TransactionRowTitle />
          <TransactionRowDescription />
        </>
      )}
    </span>
  );
};

/** Props of the title in the row. */
export interface TransactionRowTitleProps extends ElementProps<"span"> {
  /** What stands there in place of our own. @default the title */
  children?: Content;
}

/** Says who got the money, or who sent it. */
export const TransactionRowTitle = (props: TransactionRowTitleProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { title } = useRow("TransactionRow.Title");
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.title, local.class)}>
      {local.children ?? title()}
    </span>
  );
};

/** Props of the small line below the title. */
export interface TransactionRowDescriptionProps {
  /** A text: letters that change slide. @default the description, or the word of the status */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Says when, how and what for, or where the payment stands. */
export const TransactionRowDescription = (props: TransactionRowDescriptionProps): JSX.Element => {
  const { description } = useRow("TransactionRow.Description");
  return (
    <TextSwapRoot class={composeSlotClassName(SLOTS.description, props.class)}>
      {(props.children ?? description()) as string}
    </TextSwapRoot>
  );
};

/** Props of the amount at the end of the row. */
export interface TransactionRowAmountProps extends ElementProps<"span"> {
  /** It moves as one piece, so it can be more than one line. @default the amount */
  children?: Content;
}

/** Shows the amount, which grows large in the open receipt. */
export const TransactionRowAmount = (props: TransactionRowAmountProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { amount } = useRow("TransactionRow.Amount");
  return (
    <span
      data-slot="transaction-row-amount"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.amount, local.class)}
      data-transaction-amount=""
    >
      {local.children ?? amount()}
    </span>
  );
};
