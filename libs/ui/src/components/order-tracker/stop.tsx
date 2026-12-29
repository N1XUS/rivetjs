import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { orderTrackerVariants } from "../../../styles/src/components/order-tracker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren, PartProps } from "../../utils/part-props.ts";
import { useTracker } from "./context.ts";

const SLOTS = orderTrackerVariants();

/** The place of the stop around a label, -1 outside of any. */
const StopContext = createContext(-1);

/** What the function child of `OrderTracker.Stop` gets. */
export interface OrderStopState {
  /** The `id` the app gave the stop. */
  id: string;
  /** The place of the stop on the road, from 0. */
  index: number;
  /** The word of the stop, which may change on the way. */
  label: () => string;
  /** The parcel has been there. It turns on when the parcel comes, not when the news do. */
  isReached: () => boolean;
  /** The last one it has reached, as the news say. */
  isCurrent: () => boolean;
  /** The word as we draw it, to put something next to it. */
  defaultChildren: () => Content;
}

/** The props of one stop on the road. */
export interface OrderTrackerStopProps extends ElementProps<"li"> {
  /** The place of the stop on the road, from 0. */
  index: number;
  /** Under the dot. A function gets the stop. What is not our word is seen on narrow screens too. @default the word */
  children?: PartChildren<OrderStopState>;
}

/** One stop: a dot on the road, and what stands under it. */
export const OrderTrackerStop = (props: OrderTrackerStopProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "index", "ref", "style"]);
  const { view, steps, come } = useTracker("OrderTracker.Stop");
  const [index, first] = untrack(() => [local.index, view()] as const);
  /** Where it stands on the road, 0 to 1. It moves when the order gets more steps. */
  const place = (): string => String(+(index / Math.max(1, steps().length - 1)).toFixed(4));
  return (
    <li
      data-slot={local.children === undefined ? undefined : "order-tracker-stop"}
      {...rest}
      ref={local.ref}
      aria-current={index === Math.max(0, first.reached) ? "step" : undefined}
      class={composeSlotClassName(SLOTS.stop, local.class)}
      data-order-stop=""
      data-reached={index <= first.reached ? "" : undefined}
      style={{ "--at": place(), ...((local.style as object | undefined) ?? {}) }}
    >
      {local.children === undefined ? (
        <StopWord index={index} />
      ) : (
        <Provider token={StopContext} value={index}>
          {renderChildren(local.children, {
            get id() {
              return untrack(steps)[index]!.id;
            },
            index,
            label: () => steps()[index]?.label ?? "",
            isReached: () => index <= come(),
            isCurrent: () => index === Math.max(0, view().reached),
            defaultChildren: () => <OrderTrackerStopLabel />,
          } satisfies OrderStopState)}
        </Provider>
      )}
    </li>
  );
};

/** What the word of a stop needs. */
interface StopWordProps {
  /** Which stop it is, counted from 0. */
  index: number;
}

/** The word of a stop. The tracker writes it, unless there are children. */
const StopWord = (props: PartProps<"span"> & StopWordProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "index", "ref"]);
  const { view } = useTracker("OrderTracker.StopLabel");
  return (
    <span
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.label, local.class)}
      data-order-label={local.children === undefined ? "" : undefined}
    >
      {local.children ?? untrack(() => view().labels[local.index] ?? "")}
    </span>
  );
};

/** The props of the word under a dot. `children` replaces it. */
export interface OrderTrackerStopLabelProps extends PartProps<"span"> {}

/** The word under a dot. On a narrow road only the current one is seen, the others are still read out. */
export const OrderTrackerStopLabel = (props: OrderTrackerStopLabelProps): JSX.Element => {
  const index = useContext(StopContext);
  if (index < 0) throw new Error("OrderTracker.StopLabel outside OrderTracker.Stop");
  return <StopWord {...props} index={index} />;
};
