import { untrack } from "@rivetjs/reactivity";
import { bindRef, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { cashflowLineVariants } from "../../../styles/src/components/cashflow-line/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { keptStyle } from "../../utils/kept-style.ts";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useCashflow } from "./context.ts";
import type { CashflowItem } from "./root-props.ts";

const SLOTS = cashflowLineVariants();

/** What the function child of `Tip` gets. */
export interface CashflowLineTipState {
  /** The day it speaks about, as an ISO date. */
  date: () => string;
  /** The same day in the words of the language. */
  day: () => string;
  /** What is there at the end of that day, as it is written. */
  balance: () => string;
  /** Bills and pay of that day. */
  items: () => readonly CashflowItem[];
  /** The bill in the hand, missing when only the line is read. */
  dragged: () => CashflowItem | undefined;
}

/** Props of the bubble above the line. */
export interface CashflowLineTipProps extends ElementProps<"span"> {
  /** Words of yours, or a function that gets the day. @default the balance and the day; for a bill in the hand the day and its amount */
  children?: PartChildren<CashflowLineTipState>;
}

/** Stands above the day that is read, or above the bill in the hand. A screen reader hears the controls instead. */
export const CashflowLineTip = (props: CashflowLineTipProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "style"]);
  const { all, balanceOn, last, state, words } = useCashflow("CashflowLine.Tip");
  const element = createRef<HTMLSpanElement>();
  const tip: CashflowLineTipState = {
    date: () => last().date,
    day: () => words.dateText(last().date, "long"),
    balance: () => words.money(balanceOn(last().date)),
    items: () => all().filter(({ id }) => state.dates()[id] === last().date),
    dragged: () => all().find(({ id }) => id === last().id),
  };
  return (
    <span
      aria-hidden="true"
      data-slot="cashflow-line-tip"
      {...rest}
      ref={(node) => {
        bindRef(node, element as never);
        bindRef(node, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.tip, local.class)}
      data-cashflow-tip=""
      style={
        local.style && {
          ...styleOf(local.style),
          ...keptStyle(untrack(element), { transform: "none" }),
        }
      }
    >
      {local.children === undefined ? (
        <>
          <span class={SLOTS.tipTitle()} data-cashflow-tip-title="" />
          <span class={SLOTS.tipText()} data-cashflow-tip-text="" />
        </>
      ) : (
        renderChildren(local.children, tip)
      )}
    </span>
  );
};
