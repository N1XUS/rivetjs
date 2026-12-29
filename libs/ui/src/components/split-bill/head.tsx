import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { splitBillVariants } from "../../../styles/src/components/split-bill/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { useBill } from "./context.ts";

const SLOTS = splitBillVariants();

/** The props of the line over the bar. `children` replaces `label` and `Total`. */
export interface SplitBillHeadProps extends PartProps<"div"> {}

/** What the bill is for, and what there is to pay. */
export const SplitBillHead = (props: SplitBillHeadProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { label } = useBill("SplitBill.Head");
  return (
    <div
      data-slot="split-bill-head"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.head, local.class)}
    >
      {local.children ?? (
        <>
          <span class={SLOTS.title()}>{label()}</span>
          <SplitBillTotal />
        </>
      )}
    </div>
  );
};

/** The props of the total. The bill writes its digits: it takes no children. */
export interface SplitBillTotalProps extends ElementProps<"span"> {}

/** What there is to pay. The digits roll when it changes. */
export const SplitBillTotal = (props: SplitBillTotalProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { firstTotal } = useBill("SplitBill.Total");
  return (
    <span
      data-slot="split-bill-total"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.total, local.class)}
      data-split-total=""
    >
      {firstTotal}
    </span>
  );
};
