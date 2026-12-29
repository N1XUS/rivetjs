import { formatWindow, orderView, windowEnds } from "@rivetjs/cdk/order-tracker";
import type {
  OrderNote,
  OrderStatus,
  OrderStep,
  OrderView,
  OrderWindow,
  OrderWindowEnds,
  TimeFormat,
  TimePlace,
} from "@rivetjs/cdk/order-tracker";

import type { OrderTrackerState } from "./context.ts";

/** The props that say what is known about the order. */
export interface OrderProps {
  /** The stops on the way, 3 to 6. A label may change while the parcel is on its way. */
  steps: readonly OrderStep[];
  /** `id` of the last stop it has reached, `null` before the first. At the last one it is delivered, unless `status` is `"failed"`. */
  step: string | null;
  /** `"late"`: it comes, but not as promised. `"failed"`: nobody was home. Say why in `detail`. @default "onTime" */
  status?: OrderStatus;
  /** Where it is, in a few words: "On the way". */
  title: string;
  /**
   * Under it. A function gets the window as text, `(window) => window + ", 4 stops before you"`, and its two ends,
   * `(window, { to }) => "Before " + to`. @default the window
   */
  detail?: string | ((window: string, ends: OrderWindowEnds) => string);
  /** When it comes, as far as it is known now: from, to. A day or longer is written in days. */
  window?: OrderWindow | null;
  /** The window it was ordered for. The axis shows this one, so a narrower window looks narrower. @default `window` */
  promised?: OrderWindow;
  /** What has happened so far, the latest first. */
  notes?: readonly OrderNote[];
  /** Time zone of the address: `"Europe/Berlin"`. The server and the browser have to write the same times. */
  timeZone: string;
  /** Writes a time your way, wherever one stands: `"window"`, `"note"` or `"axis"`. `undefined` leaves it to the language. */
  formatTime?: (time: Date, place: TimePlace) => string | undefined;
  /** Language of all times on the page. @default the nearest I18nProvider */
  locale?: string;
}

/** The order as the root and its parts read it. */
export interface OrderSource {
  /** Everything the page shows of the order. */
  view: () => OrderView;
  /** The language, the zone and the words of the app for times. */
  format: () => TimeFormat;
}

/** Reads the order from the live props of the root. */
export function createOrderSource(props: OrderProps, nearestLocale: string): OrderSource {
  // Every part asks for the view. It is made again only when something in the order is new.
  let lastValues: unknown[] = [];
  let lastView: OrderView | undefined;
  const source: OrderSource = {
    format: () => ({
      timeZone: props.timeZone,
      locale: props.locale ?? nearestLocale,
      formatTime: props.formatTime,
    }),
    view() {
      const input = {
        steps: props.steps,
        step: props.step,
        status: props.status,
        title: props.title,
        detail: props.detail,
        window: props.window,
        promised: props.promised,
        notes: props.notes,
        ...source.format(),
      };
      const values = Object.values(input);
      if (!lastView || values.some((value, i) => value !== lastValues[i])) {
        lastValues = values;
        lastView = orderView(input);
      }
      return lastView;
    },
  };
  return source;
}

/** Makes what `useOrderTracker()` gives. `come` is the last stop the parcel has come to on the page. */
export function createState(props: OrderProps, source: OrderSource, come: () => number): OrderTrackerState {
  const { format, view } = source;
  /** Writes both ends of the window, empty without one. */
  const ends = (): readonly [from: string, to: string] =>
    props.window ? windowEnds(props.window, format()) : ["", ""];
  const state: OrderTrackerState = {
    status: () => view().status,
    title: () => props.title,
    detail: () => view().detail,
    window: () => (props.window ? formatWindow(props.window, format()) : ""),
    from: () => ends()[0],
    to: () => ends()[1],
    reached: () => view().reached,
    step: () => props.steps[view().reached],
    parcel() {
      const { parcel, reached } = view();
      return parcel === "delivered" && come() < reached ? "packed" : parcel;
    },
    notes: () => view().notes,
  };
  return state;
}
