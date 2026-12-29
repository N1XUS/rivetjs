import type { SplitBillValue } from "@rivetjs/cdk/split-bill";

import type { Given } from "../../utils/given.ts";
import type { SplitBillLabels } from "./labels.ts";

/** Somebody who can take part. */
export interface SplitBillPerson {
  /** Names the person in `value`. */
  id: string;
  /** The name that is written, and read out with the amount. */
  name: string;
  /** Address of a picture. Without it the first letter of the name stands there. */
  image?: string;
  /** Color of their part: any CSS color. @default the chart colors, one after the other */
  color?: string;
}

/** The props that say what there is to pay, and who pays it. */
export interface SplitBillOwnProps {
  /** What there is to pay, in the smallest unit (`8640` for €86.40). When it changes everybody keeps their part of it. */
  total: number;
  /** Everybody who can take part, in the order of the bar. Somebody who is added later joins with a press, or through `value`. */
  people: readonly SplitBillPerson[];
  /** What everybody pays, in the smallest unit, by id. Who does not take part is not in it. */
  value?: Given<SplitBillValue>;
  /** What everybody pays at first, when the bill keeps that by itself. @default the same for everybody */
  defaultValue?: SplitBillValue;
  /** With every change, also while a finger moves a line, and when another `total` changes the parts. */
  onChange?: (value: SplitBillValue) => void;
  /** The finger let go, or a key or a button was pressed. */
  onChangeEnd?: (value: SplitBillValue) => void;
  /** The smallest step of a line, in the smallest unit. A key moves ten of them. @default 10 */
  step?: number;
  /** The currency as an ISO 4217 code. @default "USD" */
  currency?: string;
  /** Language of all numbers in the bill. @default the nearest I18nProvider */
  locale?: string;
  /** Whether nobody can change anything right now. */
  isDisabled?: boolean;
  /** Leaves out the ticks in the hand. */
  isSilent?: boolean;
  /** Your words in place of ours. */
  labels?: Partial<SplitBillLabels>;
}
