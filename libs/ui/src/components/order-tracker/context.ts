import type { OrderNoteView, OrderStatus, OrderStep, OrderView } from "@rivetjs/cdk/order-tracker";
import { createContext, useContext } from "@rivetjs/reactivity";

/** What a function child of `Title`, `Detail` and `Parcel` gets, and `useOrderTracker()`. */
export interface OrderTrackerState {
  /** Whether it comes as promised, late, or not at all. */
  status: () => OrderStatus;
  /** Where the order is, in the words of the app. */
  title: () => string;
  /** The line under the title: yours, or the window. */
  detail: () => string;
  /** The window as text, empty without one. */
  window: () => string;
  /** The earliest time as text, empty without a window. */
  from: () => string;
  /** The latest time as text, empty without a window. */
  to: () => string;
  /** Index of the last stop it has reached, as the news say; -1 before the first. */
  reached: () => number;
  /** The last stop it has reached, if there is any. */
  step: () => OrderStep | undefined;
  /** `"open"`: before the first stop. `"packed"`: on its way. `"delivered"`: the parcel has come to the last stop. */
  parcel: () => OrderView["parcel"];
  /** What has happened so far, the latest first. */
  notes: () => readonly OrderNoteView[];
}

/** What the root shares with its parts, more than an app gets. */
export interface OrderTrackerContextValue {
  /** Everything the page shows of the order, as the news say. */
  view: () => OrderView;
  /** The stops on the way, as the app gave them. */
  steps: () => readonly OrderStep[];
  /** The last stop the parcel has come to on the page: later than the news. */
  come: () => number;
  /** The notes as they stand in their rows. */
  drawn: () => readonly OrderNoteView[];
  /** What an app gets, too. */
  state: OrderTrackerState;
}

export const OrderTrackerContext = createContext<OrderTrackerContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useTracker = (part: string): OrderTrackerContextValue => {
  const context = useContext(OrderTrackerContext);
  if (!context) throw new Error(`${part} outside OrderTracker`);
  return context;
};

/** The state of the tracker, for a component of yours inside it. */
export const useOrderTracker = (): OrderTrackerState => useTracker("useOrderTracker").state;
