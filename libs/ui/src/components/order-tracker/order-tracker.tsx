// OrderTracker: where an order is, and when it comes: a window that gets narrower the closer the parcel is. Spec:
// docs/design/specs/2026-12-24-shop-components-design.md.
// - Behaviour is `attachOrderTracker` of `@rivetjs/cdk/order-tracker`; this file is markup and data.
// - Every state is a prop. The server renders any of them complete, so a page opened in the middle replays nothing. No clock inside.
// - What to do next (a neighbour, a new day, thanks) belongs to the app: children after the parts.
import { useLocale } from "@rivetjs/cdk/i18n";
import { attachOrderTracker, orderView } from "@rivetjs/cdk/order-tracker";
import type { OrderNote, OrderStatus, OrderStep, OrderTrackerController, OrderView, OrderWindow } from "@rivetjs/cdk/order-tracker";
import { createContext, onCleanup, untrack, useContext } from "@rivetjs/reactivity";
import { clientEffect, For, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check, Package } from "lucide";

import { orderTrackerVariants } from "../../../styles/src/components/order-tracker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { keptStyle } from "../../utils/kept-style.ts";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = orderTrackerVariants();

type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref" | "title"> & { class?: string; children?: Content };

interface OrderTrackerContextValue {
  view?: () => OrderView;
}
const OrderTrackerContext = createContext<OrderTrackerContextValue>({});
const useView = (): (() => OrderView) => (useContext(OrderTrackerContext) as Required<OrderTrackerContextValue>).view;

const indexes = (count: number): number[] => Array.from({ length: count }, (_, i) => i);

/* -------------------------------------------------------------------------------------------------
 * OrderTracker Root
 * -----------------------------------------------------------------------------------------------*/
interface OrderTrackerRootProps extends DivProps {
  /** The stops on the way, 3 to 6. A label may change while the parcel is on its way. */
  steps: readonly OrderStep[];
  /** `id` of the last stop it has reached, `null` before the first. At the last one it is delivered, unless `status` is `"failed"`. */
  step: string | null;
  /** `"late"`: it comes, but not as promised. `"failed"`: nobody was home. Say why in `detail`. @default "onTime" */
  status?: OrderStatus;
  /** Where it is, in a few words: "On the way". */
  title: string;
  /** Under it. A function gets the window as text: `(window) => window + ", 4 stops before you"`. @default the window */
  detail?: string | ((window: string) => string);
  /** When it comes, as far as it is known now: from, to. A day or longer is written in days. */
  window?: OrderWindow | null;
  /** The window it was ordered for. The axis shows this one, so a narrower window looks narrower. @default `window` */
  promised?: OrderWindow;
  /** What happened, the latest first. */
  notes?: readonly OrderNote[];
  /** Time zone of the address: `"Europe/Berlin"`. The server and the browser have to write the same times. */
  timeZone: string;
  /** @default the nearest I18nProvider */
  locale?: string;
  /** @default all parts, without pictures */
  children?: Content;
}

const OrderTrackerRoot = (props: OrderTrackerRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "detail",
    "locale",
    "notes",
    "promised",
    "status",
    "step",
    "steps",
    "timeZone",
    "title",
    "window",
  ]);
  const near = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const view = (): OrderView =>
    orderView({
      steps: local.steps,
      step: local.step,
      status: local.status,
      title: local.title,
      detail: local.detail,
      window: local.window,
      promised: local.promised,
      notes: local.notes,
      timeZone: local.timeZone,
      locale: local.locale ?? near,
    });
  let tracker: OrderTrackerController | undefined;
  clientEffect(
    () => {
      const now = view();
      const element = untrack(root);
      if (!element) return;
      tracker ??= attachOrderTracker(element);
      tracker.show(now);
    },
    { when: "interaction" },
  );
  onCleanup(() => tracker?.destroy());

  const first = untrack(view);
  return (
    <div
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-close={first.isClose ? "" : undefined}
      data-order-tracker=""
      data-parcel={first.parcel}
      data-slot="order-tracker"
      data-status={first.status}
    >
      <Provider token={OrderTrackerContext} value={{ view }}>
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

/* -------------------------------------------------------------------------------------------------
 * OrderTracker Header, Road
 * -----------------------------------------------------------------------------------------------*/
interface OrderTrackerHeaderProps extends Omit<DivProps, "children"> {
  /** Level of the heading. @default 3 */
  level?: 2 | 3 | 4 | 5 | 6;
}

const OrderTrackerHeader = (props: OrderTrackerHeaderProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "level"]);
  const first = untrack(useView());
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.header, local.class)} data-slot="order-tracker-header">
      <div role="heading" aria-level={local.level ?? 3} dir="auto" class={SLOTS.title()} data-order-title="">
        {first.title}
      </div>
      <p dir="auto" class={SLOTS.detail()} data-order-detail="">
        {first.detail}
      </p>
    </div>
  );
};

interface OrderTrackerRoadProps extends DivProps {
  /** Pictures of what is in the parcel, one to three `<img>`. It rides on the road with them. */
  children?: Content;
}

const OrderTrackerRoad = (props: OrderTrackerRoadProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "style"]);
  const view = useView();
  const count = (): number => view().labels.length;
  const isLong = (): boolean => view().labels.some((label) => label.split(/\s/).some((word) => word.length > 7));
  const place = untrack(() => Math.max(0, view().reached) / Math.max(1, count() - 1));
  const root = createRef<HTMLDivElement>();
  return (
    <div
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.road, local.class)}
      data-long={isLong() ? "" : undefined}
      data-order-road=""
      data-slot="order-tracker-road"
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
            const [i, now] = untrack(() => [index(), view()] as const);
            return (
              <li
                aria-current={i === Math.max(0, now.reached) ? "step" : undefined}
                class={SLOTS.stop()}
                data-order-stop=""
                data-reached={i <= now.reached ? "" : undefined}
                style={{ "--at": String(+(i / Math.max(1, now.labels.length - 1)).toFixed(4)) }}
              >
                <span class={SLOTS.label()} data-order-label="">
                  {now.labels[i]!}
                </span>
              </li>
            );
          }}
        </For>
      </ol>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * OrderTracker Window, Notes
 * -----------------------------------------------------------------------------------------------*/
interface OrderTrackerWindowProps extends Omit<DivProps, "children"> {}

/** For the eye: the same times are words in the header. */
const OrderTrackerWindow = (props: OrderTrackerWindowProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "style"]);
  const { axis } = untrack(useView());
  const root = createRef<HTMLDivElement>();
  return (
    <div
      aria-hidden="true"
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.axis, local.class)}
      data-none={axis ? undefined : ""}
      data-order-axis=""
      data-slot="order-tracker-window"
      style={{
        ...keptStyle(root(), { "--order-from": String(axis?.from ?? 0), "--order-to": String(axis?.to ?? 1) }),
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

interface OrderTrackerNotesProps extends Omit<JSX.IntrinsicElements["ul"], "class" | "children" | "ref"> {
  class?: string;
  /** How many of the latest notes. Their places are there from the start, so nothing below moves. @default 3 */
  count?: number;
}

const OrderTrackerNotes = (props: OrderTrackerNotesProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "count"]);
  const { notes } = untrack(useView());
  return (
    <ul {...rest} class={composeSlotClassName(SLOTS.notes, local.class)} data-order-notes="" data-slot="order-tracker-notes">
      {indexes(local.count ?? 3).map((i) => {
        const note = notes[i];
        return (
          <li class={SLOTS.note()} data-none={note ? undefined : ""} data-order-note="" data-problem={note?.isProblem ? "" : undefined}>
            <time class={SLOTS.time()} dateTime={note?.dateTime ?? ""}>
              {note?.time ?? ""}
            </time>
            <span class={SLOTS.text()} data-order-text="">
              {note?.text ?? ""}
            </span>
          </li>
        );
      })}
    </ul>
  );
};

export { OrderTrackerRoot, OrderTrackerHeader, OrderTrackerRoad, OrderTrackerWindow, OrderTrackerNotes };
export type {
  OrderNote,
  OrderStatus,
  OrderStep,
  OrderTrackerHeaderProps,
  OrderTrackerNotesProps,
  OrderTrackerRoadProps,
  OrderTrackerRootProps,
  OrderTrackerWindowProps,
  OrderWindow,
};
