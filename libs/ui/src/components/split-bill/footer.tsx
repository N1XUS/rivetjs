import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { splitBillVariants } from "../../../styles/src/components/split-bill/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { useBill } from "./context.ts";

const SLOTS = splitBillVariants();

/** The props of the last line. More buttons stand beside the `EvenButton`: a tip, one that asks for the money. */
export interface SplitBillFooterProps extends PartProps<"div"> {}

/** The buttons under the people. */
export const SplitBillFooter = (props: SplitBillFooterProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  useBill("SplitBill.Footer");
  return (
    <div
      data-slot="split-bill-footer"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.footer, local.class)}
    >
      {local.children ?? <SplitBillEvenButton />}
    </div>
  );
};

/** The props of the button that makes all parts the same. `children` replaces its words. */
export interface SplitBillEvenButtonProps extends PartProps<"button"> {}

/** Lets everybody who takes part pay the same. */
export const SplitBillEvenButton = (props: SplitBillEvenButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "disabled", "onClick", "ref"]);
  const { bill, isDisabled, words } = useBill("SplitBill.EvenButton");
  return (
    <button
      type="button"
      data-slot="split-bill-even"
      disabled={isDisabled() || local.disabled}
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.button, local.class)}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) bill.even();
      }}
    >
      {local.children ?? words("even")}
    </button>
  );
};
