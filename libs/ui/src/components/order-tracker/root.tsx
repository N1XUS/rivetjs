import { useLocale } from "@rivetjs/cdk/i18n";
import { attachOrderTracker } from "@rivetjs/cdk/order-tracker";
import type { OrderTrackerController, OrderTrackerOptions } from "@rivetjs/cdk/order-tracker";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { orderTrackerVariants } from "../../../styles/src/components/order-tracker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { bindBoth } from "./bind-both.tsx";
import { OrderTrackerContext } from "./context.ts";
import type { OrderTrackerContextValue } from "./context.ts";
import { createDrawnNotes } from "./drawn-notes.ts";
import { OrderTrackerHeader } from "./header.tsx";
import { OrderTrackerNotes } from "./notes.tsx";
import { createOrderSource, createState } from "./order-props.ts";
import type { OrderProps } from "./order-props.ts";
import { OrderTrackerRoad } from "./road.tsx";
import { OrderTrackerWindow } from "./window.tsx";

const SLOTS = orderTrackerVariants();

/** What an app passes to `OrderTracker`: everything it knows about the order. */
export interface OrderTrackerRootProps extends Omit<ElementProps<"div">, "title">, OrderProps {
  /** The parts, in a layout of yours. @default all parts, without pictures */
  children?: Content;
}

/** Shows any state of an order at once, and the way there when it changes. It has no clock of its own. */
export const OrderTrackerRoot = (props: OrderTrackerRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "detail",
    "formatTime",
    "locale",
    "notes",
    "promised",
    "ref",
    "status",
    "step",
    "steps",
    "timeZone",
    "title",
    "window",
  ]);
  const root = createRef<HTMLDivElement>();
  const source = createOrderSource(local, useLocale().locale);
  const { view } = source;
  const first = untrack(view);
  // Only content of the app reads these two, and without children there is none.
  const reached = local.children === undefined ? undefined : signal(first.reached);
  const version = local.children === undefined ? undefined : signal(0);
  const drawn = createDrawnNotes(first.notes, version);
  /** Tells content of the app that the parcel has come to another stop. */
  const onReach = (index: number): void => void reached?.set(index);
  const options: OrderTrackerOptions = { first, ...(reached && { onReach, onNotes: drawn.write }) };
  let tracker: OrderTrackerController | undefined;
  /** Shows what the app knows by now. Attaches the behaviour first, so that a page nobody touches runs nothing. */
  const showNews = (): void => {
    const news = view();
    const element = untrack(root);
    if (!element) return;
    tracker ??= attachOrderTracker(element, options);
    tracker.show(news);
    drawn.write(news.notes);
  };
  clientEffect(showNews, { when: "interaction" });
  onCleanup(() => tracker?.destroy());

  /** The last stop the parcel has come to on the page. */
  const come = (): number => reached?.() ?? view().reached;
  const context: OrderTrackerContextValue = {
    view,
    steps: () => local.steps,
    come,
    drawn: drawn.read,
    state: createState(local, source, come),
  };
  return (
    <div
      data-slot="order-tracker"
      {...rest}
      ref={(element) => bindBoth(element, root, local.ref)}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-close={first.isClose ? "" : undefined}
      data-order-tracker=""
      data-parcel={first.parcel}
      data-status={first.status}
    >
      <Provider token={OrderTrackerContext} value={context}>
        {local.children ?? (
          <>
            <OrderTrackerHeader />
            <OrderTrackerRoad />
            <OrderTrackerWindow />
            <OrderTrackerNotes />
          </>
        )}
      </Provider>
      <div role="status" class={SLOTS.announcer()} data-order-status="" data-slot="order-tracker-status" />
    </div>
  );
};
