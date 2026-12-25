import { TransactionRowActions, TransactionRowDetail, TransactionRowList, TransactionRowRoot } from "./transaction-row.tsx";
import type { TransactionRowActionsProps, TransactionRowDetailProps, TransactionRowListProps, TransactionRowRootProps } from "./transaction-row.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const TransactionRow = Object.assign(TransactionRowRoot, {
  Root: TransactionRowRoot,
  List: TransactionRowList,
  Detail: TransactionRowDetail,
  Actions: TransactionRowActions,
});

export type TransactionRow = {
  Props: TransactionRowRootProps;
  RootProps: TransactionRowRootProps;
  ListProps: TransactionRowListProps;
  DetailProps: TransactionRowDetailProps;
  ActionsProps: TransactionRowActionsProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { TransactionRowActions, TransactionRowDetail, TransactionRowList, TransactionRowRoot } from "./transaction-row.tsx";
export type {
  TransactionRowActionsProps,
  TransactionRowDetailProps,
  TransactionRowLabels,
  TransactionRowListProps,
  TransactionRowStatus,
  TransactionRowRootProps,
  TransactionRowRootProps as TransactionRowProps,
} from "./transaction-row.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { transactionRowVariants } from "../../../styles/src/components/transaction-row/index.ts";

export type { TransactionRowVariants } from "../../../styles/src/components/transaction-row/index.ts";
