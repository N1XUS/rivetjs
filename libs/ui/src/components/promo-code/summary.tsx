import { untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { promoCodeVariants } from "../../../styles/src/components/promo-code/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { usePromoContext } from "./context.ts";

const SLOTS = promoCodeVariants();

/** Props of the list that holds the bill. */
export interface PromoCodeSummaryProps extends PartProps<"dl"> {
  /** `Line` and `Discount`, in the order of the bill. */
  children?: Content;
}

/** Holds the rows of the bill that the code changes. */
export const PromoCodeSummary = (props: PromoCodeSummaryProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <dl
      data-slot="promo-code-summary"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.summary, local.class)}
    >
      {local.children}
    </dl>
  );
};

/** Props of one row in the bill. */
export interface PromoCodeLineProps extends PartProps<"div"> {
  /** What the row is for, such as "Delivery". */
  children?: Content;
  /** What the row costs, in the smallest unit. Its digits roll when it changes. */
  amount: number;
  /** What it cost before, struck through beside the new amount. */
  oldAmount?: number;
  /** A word to show in place of an amount of 0, such as "Free". */
  zeroLabel?: string;
  /** Marks the last line: larger, and under a rule. */
  isTotal?: boolean;
}

/** Shows one amount of the bill, which changes in step with the others. */
export const PromoCodeLine = (props: PromoCodeLineProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "amount",
    "children",
    "class",
    "isTotal",
    "oldAmount",
    "ref",
    "zeroLabel",
  ]);
  const { controller, money } = usePromoContext("PromoCode.Line");
  const amount = createRef<HTMLElement>();
  /** Writes the amount, or the word for an amount of nothing. */
  const text = (): string => (local.amount === 0 && local.zeroLabel) || money(local.amount);
  clientEffect(
    () => {
      const [element, next, value] = [amount(), text(), local.amount];
      if (element) untrack(() => controller()?.line(element, next, value));
    },
    { when: "interaction" },
  );
  return (
    <div
      data-slot="promo-code-line"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.line, local.class)}
      data-amount={local.amount}
      data-total={local.isTotal ? "" : undefined}
    >
      <dt class={SLOTS.label()}>{local.children}</dt>
      <dd class={SLOTS.amount()}>
        {local.oldAmount === undefined ? null : <del class={SLOTS.old()}>{money(local.oldAmount)}</del>}
        <span ref={amount} data-slot="promo-code-amount">
          {untrack(text)}
        </span>
      </dd>
    </div>
  );
};
