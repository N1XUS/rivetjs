import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check, X } from "lucide";

import { transactionRowVariants } from "../../../styles/src/components/transaction-row/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useRow } from "./context.ts";
import type { TransactionRowState } from "./context.ts";

const SLOTS = transactionRowVariants();

/** Props of the picture with its marks. */
export interface TransactionRowThumbProps extends ElementProps<"span"> {
  /** What stands there, by the status. @default Picture, Ring and a Badge for settled and for failed */
  children?: PartChildren<Pick<TransactionRowState, "status" | "defaultChildren">>;
}

/** Grows in the open receipt. Hidden from a screen reader: what it says has to be in the words too. */
export const TransactionRowThumb = (props: TransactionRowThumbProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { status } = useRow("TransactionRow.Thumb");
  /** Draws our picture with its ring and badges. */
  const defaultChildren = (): Content => (
    <>
      <TransactionRowPicture />
      <TransactionRowRing />
      <TransactionRowBadge status="settled" />
      <TransactionRowBadge status="failed" />
    </>
  );
  return (
    <span
      aria-hidden="true"
      data-slot="transaction-row-thumb"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.thumb, local.class)}
      data-transaction-thumb=""
    >
      {local.children === undefined
        ? defaultChildren()
        : renderChildren(local.children, { status, defaultChildren })}
    </span>
  );
};

/** Props of the picture itself. */
export interface TransactionRowPictureProps extends ElementProps<"span"> {
  /** What stands there in place of our own. @default `image`, `icon`, or the first letter of the title */
  children?: Content;
}

/** Shows who got the money: a picture, an icon or a letter. */
export const TransactionRowPicture = (props: TransactionRowPictureProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { icon, image, title } = useRow("TransactionRow.Picture");
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.picture, local.class)}>
      {local.children ??
        (image() ? (
          <img alt="" class={SLOTS.image()} draggable={false} src={image()} />
        ) : (
          (icon() ?? [...title()][0])
        ))}
    </span>
  );
};

/** Props of the ring around the picture. */
export interface TransactionRowRingProps extends ElementProps<"svg"> {}

/** Runs around the picture while the payment is on its way. */
export const TransactionRowRing = (props: TransactionRowRingProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <svg {...rest} class={composeSlotClassName(SLOTS.ring, local.class)} viewBox="0 0 58 58">
      <rect height="54" rx="17" width="54" x="2" y="2" />
    </svg>
  );
};

/** Props of the small mark at the corner of the picture. */
export interface TransactionRowBadgeProps extends ElementProps<"span"> {
  /** Which status it stands for: it is seen only then. */
  status: "settled" | "failed";
  /** What stands there in place of our own. @default a check, or a cross */
  children?: Content;
}

/** Marks a payment that went through, or one that did not. */
export const TransactionRowBadge = (props: TransactionRowBadgeProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "status"]);
  return (
    <span
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.badge, local.class)}
      data-badge={local.status}
    >
      {local.children ?? <Icon icon={local.status === "settled" ? Check : X} />}
    </span>
  );
};
