import { untrack } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { deliveryPickerVariants } from "../../../styles/src/components/delivery-picker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useDelivery } from "./context.ts";
import type { DeliveryPickerState } from "./context.ts";

const SLOTS = deliveryPickerVariants();

/** The props of the line at the end. */
export interface DeliveryPickerSummaryProps extends ElementProps<"div"> {
  /** What stands in the line, in place of ours. @default Chosen and Cost */
  children?: PartChildren<DeliveryPickerState>;
}

/** What is chosen and what it costs, in one line at the end. */
export const DeliveryPickerSummary = (props: DeliveryPickerSummaryProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { picker } = useDelivery("DeliveryPicker.Summary");
  return (
    <div
      data-slot="delivery-picker-summary"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.summary, local.class)}
    >
      {local.children === undefined ? (
        <>
          <DeliveryPickerChosen />
          <DeliveryPickerCost />
        </>
      ) : (
        renderChildren(local.children, picker)
      )}
    </div>
  );
};

/** The props of the choice in words. The picker writes it, so there are no children. */
export interface DeliveryPickerChosenProps extends ElementProps<"span"> {}

/** Says what is chosen, as `labels.summary` puts it. */
export const DeliveryPickerChosen = (props: DeliveryPickerChosenProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { view } = useDelivery("DeliveryPicker.Chosen");
  return (
    <span
      dir="auto"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.chosen, local.class)}
      data-delivery-summary=""
    >
      {untrack(view).summary}
    </span>
  );
};

/** The props of the price. The picker writes it, so there are no children. */
export interface DeliveryPickerCostProps extends ElementProps<"span"> {}

/** What the choice costs, with everything on top. */
export const DeliveryPickerCost = (props: DeliveryPickerCostProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { view } = useDelivery("DeliveryPicker.Cost");
  return (
    <span
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.cost, local.class)}
      data-delivery-cost=""
    >
      {untrack(view).cost}
    </span>
  );
};
