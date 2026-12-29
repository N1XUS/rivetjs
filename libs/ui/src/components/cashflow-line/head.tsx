import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { cashflowLineVariants } from "../../../styles/src/components/cashflow-line/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren, PartProps } from "../../utils/part-props.ts";
import { TextSwapRoot } from "../text-swap/index.ts";
import { useCashflow } from "./context.ts";
import type { CashflowLineState } from "./context.ts";

const SLOTS = cashflowLineVariants();

/** Props of the block of words above the line. */
export interface CashflowLineHeadProps extends PartProps<"div"> {
  /** What stands above the line. @default Headline and Lowest */
  children?: Content;
}

/** Holds the words that say how the month comes out. */
export const CashflowLineHead = (props: CashflowLineHeadProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <div
      data-slot="cashflow-line-head"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.head, local.class)}
    >
      {local.children ?? (
        <>
          <CashflowLineHeadline />
          <CashflowLineLowest />
        </>
      )}
    </div>
  );
};

/** Props of the sentence above the line. */
export interface CashflowLineHeadlineProps extends ElementProps<"p"> {
  /** Words of yours, or a function that gets the month. @default whether the money is enough, and until when */
  children?: PartChildren<CashflowLineState>;
}

/** Says whether the money is enough, and until when. */
export const CashflowLineHeadline = (props: CashflowLineHeadlineProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { state } = useCashflow("CashflowLine.Headline");
  return (
    <p
      data-slot="cashflow-line-headline"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.headline, local.class)}
    >
      {local.children === undefined ? (
        <TextSwapRoot>{state.headline()}</TextSwapRoot>
      ) : (
        renderChildren(local.children, state)
      )}
    </p>
  );
};

/** Props of the smaller line of words. */
export interface CashflowLineLowestProps extends ElementProps<"p"> {
  /** Words of yours, or a function that gets the month. @default the day with the least money */
  children?: PartChildren<CashflowLineState>;
}

/** Names the day with the least money, and how much that is. */
export const CashflowLineLowest = (props: CashflowLineLowestProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { state } = useCashflow("CashflowLine.Lowest");
  return (
    <p
      data-slot="cashflow-line-lowest"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.lowest, local.class)}
    >
      {local.children === undefined ? state.lowest() : renderChildren(local.children, state)}
    </p>
  );
};
