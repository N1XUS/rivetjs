import type { TransactionRowController } from "@rivetjs/cdk/transaction-row";
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

/** Where a payment stands: on its way, through, or turned down. */
export type TransactionRowStatus = "pending" | "settled" | "failed";

/** What `useTransactionRow()` gives a component of yours inside. */
export interface TransactionRowControls {
  /** Tells whether the receipt is open, or on its way there. */
  isOpen: () => boolean;
  /** Where the payment stands, `undefined` when it needs no word. */
  status: () => TransactionRowStatus | undefined;
  /** The amount as it is written, with its sign. */
  amount: () => string;
  /** Opens or closes the receipt. Without an argument the other way round. */
  toggle: (isOpen?: boolean) => void;
}

/** What the function child of `TransactionRow` gets to draw the whole row. */
export interface TransactionRowState extends TransactionRowControls {
  /** Who got the money, or who sent it. */
  title: () => string;
  /** The description, or the word of the status. */
  description: () => string;
  /** Draws our `Head` with everything in it. */
  defaultChildren: () => Content;
}

/** What the root shares with its parts, more than an app gets. */
export interface RowContextValue extends TransactionRowState {
  /** The behaviour, attached when somebody asks for it first. */
  attach: () => TransactionRowController | undefined;
  /** Address of a picture for the thumb. */
  image: () => string | undefined;
  /** What stands in the thumb when there is no picture. */
  icon: () => Content;
  /** Where the row leads when it is a link. */
  href: () => string | undefined;
  /** Whether the row has a receipt to open. */
  isExpandable: boolean;
  /** Whether the receipt is open in the first picture. */
  isFirstOpen: boolean;
}

export const RowContext = createContext<RowContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useRow = (part: string): RowContextValue => {
  const context = useContext(RowContext);
  if (!context) throw new Error(`${part} outside TransactionRow`);
  return context;
};

/** The state of the row and its receipt, for a component of yours inside. */
export const useTransactionRow = (): TransactionRowControls => useRow("useTransactionRow");
