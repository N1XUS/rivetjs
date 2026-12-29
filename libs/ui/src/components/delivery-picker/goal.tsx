import { untrack } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { deliveryPickerVariants } from "../../../styles/src/components/delivery-picker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { useDelivery } from "./context.ts";

const SLOTS = deliveryPickerVariants();

/** The props of the goal. `children` replaces GoalText and GoalBar. */
export interface DeliveryPickerGoalProps extends PartProps<"div"> {}

/** How much is missing until the delivery is free. */
export const DeliveryPickerGoal = (props: DeliveryPickerGoalProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <div
      data-slot="delivery-picker-goal"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.goal, local.class)}
      data-delivery-goal=""
    >
      {local.children ?? (
        <>
          <DeliveryPickerGoalText />
          <DeliveryPickerGoalBar />
        </>
      )}
    </div>
  );
};

/** The props of the words over the bar. The picker writes them, so there are no children. */
export interface DeliveryPickerGoalTextProps extends ElementProps<"p"> {}

/** Says `labels.goalLeft`, or `labels.goalReached` at the end. */
export const DeliveryPickerGoalText = (props: DeliveryPickerGoalTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { view } = useDelivery("DeliveryPicker.GoalText");
  return (
    <p
      dir="auto"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.goalText, local.class)}
      data-delivery-goal-text=""
    >
      {untrack(view).goal}
    </p>
  );
};

/** The props of the bar. `class` is that of its track. */
export interface DeliveryPickerGoalBarProps extends ElementProps<"div"> {}

/** A bar that fills up on the way to the goal. */
export const DeliveryPickerGoalBar = (props: DeliveryPickerGoalBarProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { view } = useDelivery("DeliveryPicker.GoalBar");
  return (
    <div
      aria-hidden="true"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.goalTrack, local.class)}
    >
      <div
        class={SLOTS.goalBar()}
        data-delivery-goal-bar=""
        style={{ "--share": String(untrack(view).goalShare) }}
      />
    </div>
  );
};
