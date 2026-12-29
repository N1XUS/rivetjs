import type { OrderStep } from "@rivetjs/cdk/order-tracker";
import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import { For, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check, Package } from "lucide";

import { orderTrackerVariants } from "../../../styles/src/components/order-tracker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { keptStyle } from "../../utils/kept-style.ts";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { bindBoth } from "./bind-both.tsx";
import { useTracker } from "./context.ts";
import type { OrderTrackerState } from "./context.ts";
import { indexes } from "./indexes.ts";
import { OrderTrackerStop } from "./stop.tsx";

const SLOTS = orderTrackerVariants();
/** A label with a longer word needs more room than its place on the road. */
const LONG_WORD = 7;

/** The props of the road, for pictures on the parcel and stops of your own. */
export interface OrderTrackerRoadProps extends ElementProps<"div"> {
  /** Pictures of what is in the parcel, one to three `<img>`: it rides on the road with them. Or an `OrderTracker.Parcel` in its place. */
  children?: Content;
  /** Draws a stop: `(stop, index) => <OrderTracker.Stop index={index}>…</OrderTracker.Stop>`. */
  stops?: (stop: () => OrderStep, index: number) => Content;
}

/** The way of the parcel, from stop to stop. */
export const OrderTrackerRoad = (props: OrderTrackerRoadProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "stops", "style"]);
  const { view, steps } = useTracker("OrderTracker.Road");
  /** How many stops there are right now. */
  const count = (): number => view().labels.length;
  /** Tells whether a label has a word that is too long for its place. */
  const isLong = (): boolean =>
    view().labels.some((label) => label.split(/\s/).some((word) => word.length > LONG_WORD));
  const place = untrack(() => Math.max(0, view().reached) / Math.max(1, count() - 1));
  const root = createRef<HTMLDivElement>();
  return (
    <div
      data-slot="order-tracker-road"
      {...rest}
      ref={(element) => bindBoth(element, root, local.ref)}
      class={composeSlotClassName(SLOTS.road, local.class)}
      data-long={isLong() ? "" : undefined}
      data-order-road=""
      data-steps={count()}
      style={{
        ...keptStyle(root(), { "--order-place": String(+place.toFixed(4)) }),
        "--order-steps": String(count()),
        ...((local.style as object | undefined) ?? {}),
      }}
    >
      <div aria-hidden="true" class={SLOTS.tile()} data-order-tile="" data-slot="order-tracker-parcel">
        <div class={SLOTS.goods()}>{local.children}</div>
        <span class={SLOTS.flap()} />
        <span class={SLOTS.flap()} />
        <Icon icon={Package} class={SLOTS.parcel()} />
        <span class={SLOTS.tick()}>
          <Icon icon={Check} />
        </span>
      </div>
      <span aria-hidden="true" class={SLOTS.way()} />
      <span aria-hidden="true" class={SLOTS.line()} data-order-line="" />
      <ol class={SLOTS.stops()}>
        <For each={indexes(count())} by={(i) => i}>
          {(index) => {
            const i = untrack(index);
            return local.stops ? local.stops(() => steps()[i]!, i) : <OrderTrackerStop index={i} />;
          }}
        </For>
      </ol>
    </div>
  );
};

/** The props of something of yours that rides in place of our box. */
export interface OrderTrackerParcelProps extends ElementProps<"div"> {
  /** What rides on the road in place of our box: a bike, a bag, a truck. It is a picture: say in the title what it shows. */
  children?: PartChildren<OrderTrackerState>;
}

/** Stands inside `Road`. Takes the place of the box, its lid and its tick, as large as `--order-tile`. */
export const OrderTrackerParcel = (props: OrderTrackerParcelProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const tracker = useTracker("OrderTracker.Parcel");
  return (
    <div
      data-slot="order-tracker-face"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.face, local.class)}
    >
      {renderChildren(local.children, tracker.state)}
    </div>
  );
};
