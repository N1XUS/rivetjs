import { untrack } from "@rivetjs/reactivity";
import { ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { orderTrackerVariants } from "../../../styles/src/components/order-tracker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { keptStyle } from "../../utils/kept-style.ts";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { bindBoth } from "./bind-both.tsx";
import { useTracker } from "./context.ts";

const SLOTS = orderTrackerVariants();

/** The props of the axis. It is drawn from the times, so there are no children. */
export interface OrderTrackerWindowProps extends ElementProps<"div"> {}

/** The window on an axis of hours or days. For the eye only: the same times are words in the header. */
export const OrderTrackerWindow = (props: OrderTrackerWindowProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref", "style"]);
  const { axis } = untrack(useTracker("OrderTracker.Window").view);
  const root = createRef<HTMLDivElement>();
  return (
    <div
      aria-hidden="true"
      data-slot="order-tracker-window"
      {...rest}
      ref={(element) => bindBoth(element, root, local.ref)}
      class={composeSlotClassName(SLOTS.axis, local.class)}
      data-none={axis ? undefined : ""}
      data-order-axis=""
      style={{
        ...keptStyle(root(), {
          "--order-from": String(axis?.from ?? 0),
          "--order-to": String(axis?.to ?? 1),
        }),
        ...((local.style as object | undefined) ?? {}),
      }}
    >
      <div class={SLOTS.rail()}>
        <div class={SLOTS.window()} data-order-window="" />
      </div>
      <div class={SLOTS.marks()} data-order-marks="">
        {(axis?.marks ?? []).map((mark) => (
          <span style={{ "--at": String(mark.at) }}>{mark.text}</span>
        ))}
      </div>
    </div>
  );
};
