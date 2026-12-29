import {
  TransactionRowAmount,
  TransactionRowDescription,
  TransactionRowHead,
  TransactionRowName,
  TransactionRowTitle,
} from "./head.tsx";
import type {
  TransactionRowAmountProps,
  TransactionRowDescriptionProps,
  TransactionRowHeadProps,
  TransactionRowNameProps,
  TransactionRowTitleProps,
} from "./head.tsx";
import { TransactionRowList } from "./list.tsx";
import type { TransactionRowListProps } from "./list.tsx";
import { TransactionRowActions, TransactionRowDetail, TransactionRowReceipt } from "./receipt.tsx";
import type {
  TransactionRowActionsProps,
  TransactionRowDetailProps,
  TransactionRowReceiptProps,
} from "./receipt.tsx";
import { TransactionRowRoot } from "./root.tsx";
import type { TransactionRowRootProps } from "./root.tsx";
import {
  TransactionRowBadge,
  TransactionRowPicture,
  TransactionRowRing,
  TransactionRowThumb,
} from "./thumb.tsx";
import type {
  TransactionRowBadgeProps,
  TransactionRowPictureProps,
  TransactionRowRingProps,
  TransactionRowThumbProps,
} from "./thumb.tsx";

/** A payment in a list that turns into its receipt. */
export const TransactionRow = Object.assign(TransactionRowRoot, {
  Root: TransactionRowRoot,
  List: TransactionRowList,
  Head: TransactionRowHead,
  Thumb: TransactionRowThumb,
  Picture: TransactionRowPicture,
  Ring: TransactionRowRing,
  Badge: TransactionRowBadge,
  Name: TransactionRowName,
  Title: TransactionRowTitle,
  Description: TransactionRowDescription,
  Amount: TransactionRowAmount,
  Receipt: TransactionRowReceipt,
  Detail: TransactionRowDetail,
  Actions: TransactionRowActions,
});

/** The props of all parts by name, such as `TransactionRow["RootProps"]`. */
export type TransactionRow = {
  Props: TransactionRowRootProps;
  RootProps: TransactionRowRootProps;
  ListProps: TransactionRowListProps;
  HeadProps: TransactionRowHeadProps;
  ThumbProps: TransactionRowThumbProps;
  PictureProps: TransactionRowPictureProps;
  RingProps: TransactionRowRingProps;
  BadgeProps: TransactionRowBadgeProps;
  NameProps: TransactionRowNameProps;
  TitleProps: TransactionRowTitleProps;
  DescriptionProps: TransactionRowDescriptionProps;
  AmountProps: TransactionRowAmountProps;
  ReceiptProps: TransactionRowReceiptProps;
  DetailProps: TransactionRowDetailProps;
  ActionsProps: TransactionRowActionsProps;
};

export { transactionRowVariants } from "../../../styles/src/components/transaction-row/index.ts";
export type { TransactionRowVariants } from "../../../styles/src/components/transaction-row/index.ts";
export { useTransactionRow } from "./context.ts";
export type { TransactionRowControls, TransactionRowState, TransactionRowStatus } from "./context.ts";
export * from "./head.tsx";
export type { TransactionRowLabels } from "./labels.ts";
export * from "./list.tsx";
export * from "./receipt.tsx";
export * from "./root.tsx";
export type { TransactionRowRootProps as TransactionRowProps } from "./root.tsx";
export * from "./thumb.tsx";
