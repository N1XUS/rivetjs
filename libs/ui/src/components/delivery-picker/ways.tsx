import type { DeliveryWay } from "@rivetjs/cdk/delivery-picker";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { deliveryPickerVariants } from "../../../styles/src/components/delivery-picker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { SegmentItem, SegmentRoot } from "../segment/segment.tsx";
import { useDelivery } from "./context.ts";

const SLOTS = deliveryPickerVariants();

/** The props of the ways, to put your own content on their buttons. */
export interface DeliveryPickerWaysProps extends ElementProps<"div"> {
  /** What stands on the button of one way: an icon and its name. @default its `label` */
  children?: (way: () => DeliveryWay) => Content;
}

/** One button for each way of delivery. */
export const DeliveryPickerWays = (props: DeliveryPickerWaysProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { isDisabled, picker, view, ways, words } = useDelivery("DeliveryPicker.Ways");
  return (
    <div
      data-slot="delivery-picker-ways"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.ways, local.class)}
    >
      <SegmentRoot
        aria-label={words.ways}
        class={SLOTS.segment()}
        isDisabled={isDisabled()}
        selectedKey={view().value?.way ?? ""}
        onSelectionChange={(key) => picker.chooseWay(String(key))}
      >
        <For each={ways()} by={(each) => each.id}>
          {(each) => (
            <SegmentItem class={SLOTS.way()} id={each().id}>
              {local.children ? local.children(each) : each().label}
            </SegmentItem>
          )}
        </For>
      </SegmentRoot>
    </div>
  );
};
