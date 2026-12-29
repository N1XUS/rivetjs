import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { PartProps } from "../../utils/part-props.ts";
import type { CashflowLineLabels } from "./labels.ts";

/** A bill or a payment on one day of the month. */
export interface CashflowItem {
  /** Tells this one apart from all others. */
  id: string;
  /** What people call it, such as "Rent". */
  name: string;
  /** Money in is positive, a bill is negative. In the smallest unit. */
  amount: number;
  /** ISO date of its day, such as `"2026-12-15"`. */
  date: string;
  /** Anything of 18 px: `<Icon icon={House} />`. @default the first letter of the name */
  icon?: Content;
  /** It cannot be moved: a salary. */
  isFixed?: boolean;
}

/** The month worked out. Amounts are in the smallest unit, dates are ISO dates. */
export interface CashflowLinePlan {
  /** What is there at the end of each day shown. */
  balances: readonly number[];
  /** The day with the least money, from today on. */
  lowest: CashflowLowestDay;
  /** The first day from today on that ends below zero. */
  outOn: string | undefined;
}

/** What is left on the day with the least money. */
interface CashflowLowestDay {
  /** The day as an ISO date, such as `"2026-12-15"`. */
  date: string;
  /** What is there in the evening, in the smallest unit. */
  balance: number;
}

/** What an app passes to `CashflowLine`: a month, its money and its bills. */
export interface CashflowLineRootProps extends PartProps<"div"> {
  /** The first day shown, as an ISO date. */
  start: string;
  /** How many days are shown. @default 31 */
  days?: number;
  /** ISO date. What is on this day or before only counts, it does not stand on the line. */
  today: string;
  /** What there is before the first day, in the smallest unit. */
  balance: number;
  /** What an ordinary day costs, in the smallest unit. @default 0 */
  daily?: number;
  /** Bills and pay of the month, in any order. */
  items: readonly CashflowItem[];
  /** A bill was let go on another day, or moved with a key. */
  onMove?: (id: string, date: string) => void;
  /** The month came out differently, also while a bill is in the hand. */
  onPlanChange?: (plan: CashflowLinePlan) => void;
  /** ISO 4217 code of the currency for all amounts. @default "USD" */
  currency?: string;
  /** Language of numbers and dates. @default the nearest I18nProvider */
  locale?: string;
  /** Another way to write an amount. It comes in the smallest unit. */
  formatAmount?: (amount: number) => string;
  /** Another way to write a day. `"short"` is for the days below the line. It comes as an ISO date. */
  formatDate?: (date: string, size: "long" | "short") => string;
  /** Keeps people from moving and pressing bills. */
  isDisabled?: boolean;
  /** Turns off the haptic ticks while a bill passes days. */
  isSilent?: boolean;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<CashflowLineLabels>;
  /** The layout, from the parts. @default Head and Field */
  children?: Content;
}

/** The props the root uses itself. All others go to its element. */
export const OWN_PROPS = [
  "balance",
  "children",
  "class",
  "currency",
  "daily",
  "days",
  "formatAmount",
  "formatDate",
  "isDisabled",
  "isSilent",
  "items",
  "labels",
  "locale",
  "onMove",
  "onPlanChange",
  "ref",
  "start",
  "style",
  "today",
] as const;

/** The props of the root that its helpers read, each one live. */
export type OwnProps = Pick<CashflowLineRootProps, (typeof OWN_PROPS)[number]>;
