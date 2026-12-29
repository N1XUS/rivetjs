import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { orderTrackerVariants } from "../../../styles/src/components/order-tracker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useTracker } from "./context.ts";
import type { OrderTrackerState } from "./context.ts";

const SLOTS = orderTrackerVariants();

/** The level of a heading. The first one belongs to the page. */
type Level = 2 | 3 | 4 | 5 | 6;

/** The props of the words over the road. */
export interface OrderTrackerHeaderProps extends ElementProps<"div"> {
  /** Level of the heading, when it is ours. @default 3 */
  level?: Level;
  /** What stands in the header, in place of ours. @default Title and Detail */
  children?: Content;
}

/** Where the order is and when it comes, in words. */
export const OrderTrackerHeader = (props: OrderTrackerHeaderProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "level", "ref"]);
  return (
    <div
      data-slot="order-tracker-header"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.header, local.class)}
    >
      {local.children ?? (
        <>
          <OrderTrackerTitle level={local.level} />
          <OrderTrackerDetail />
        </>
      )}
    </div>
  );
};

/** The props of the title, which is a heading. */
export interface OrderTrackerTitleProps extends ElementProps<"div"> {
  /** Level of the heading for screen readers. @default 3 */
  level?: Level;
  /** In place of the words: a link, a badge beside them. A function gets the state. Your own words change without our motion. */
  children?: PartChildren<OrderTrackerState>;
}

/** Where the order is, in a few words. */
export const OrderTrackerTitle = (props: OrderTrackerTitleProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "level", "ref"]);
  const tracker = useTracker("OrderTracker.Title");
  return (
    <div
      role="heading"
      aria-level={local.level ?? 3}
      dir="auto"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.title, local.class)}
      data-order-title={local.children === undefined ? "" : undefined}
    >
      {local.children === undefined
        ? untrack(tracker.state.title)
        : renderChildren(local.children, tracker.state)}
    </div>
  );
};

/** The props of the line under the title. */
export interface OrderTrackerDetailProps extends ElementProps<"p"> {
  /** In place of the line under the title. A function gets the state. */
  children?: PartChildren<OrderTrackerState>;
}

/** When the order comes, or what the app says instead. */
export const OrderTrackerDetail = (props: OrderTrackerDetailProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const tracker = useTracker("OrderTracker.Detail");
  return (
    <p
      dir="auto"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.detail, local.class)}
      data-order-detail={local.children === undefined ? "" : undefined}
    >
      {local.children === undefined
        ? untrack(tracker.state.detail)
        : renderChildren(local.children, tracker.state)}
    </p>
  );
};
