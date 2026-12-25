import { OrderTrackerHeader, OrderTrackerNotes, OrderTrackerRoad, OrderTrackerRoot, OrderTrackerWindow } from "./order-tracker.tsx";
import type {
  OrderTrackerHeaderProps,
  OrderTrackerNotesProps,
  OrderTrackerRoadProps,
  OrderTrackerRootProps,
  OrderTrackerWindowProps,
} from "./order-tracker.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const OrderTracker = Object.assign(OrderTrackerRoot, {
  Root: OrderTrackerRoot,
  Header: OrderTrackerHeader,
  Road: OrderTrackerRoad,
  Window: OrderTrackerWindow,
  Notes: OrderTrackerNotes,
});

export type OrderTracker = {
  Props: OrderTrackerRootProps;
  RootProps: OrderTrackerRootProps;
  HeaderProps: OrderTrackerHeaderProps;
  RoadProps: OrderTrackerRoadProps;
  WindowProps: OrderTrackerWindowProps;
  NotesProps: OrderTrackerNotesProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { OrderTrackerHeader, OrderTrackerNotes, OrderTrackerRoad, OrderTrackerRoot, OrderTrackerWindow } from "./order-tracker.tsx";
export type {
  OrderNote,
  OrderStatus,
  OrderStep,
  OrderTrackerHeaderProps,
  OrderTrackerNotesProps,
  OrderTrackerRoadProps,
  OrderTrackerRootProps,
  OrderTrackerRootProps as OrderTrackerProps,
  OrderTrackerWindowProps,
  OrderWindow,
} from "./order-tracker.tsx";
export { formatMoment, formatWindow } from "@rivetjs/cdk/order-tracker";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { orderTrackerVariants } from "../../../styles/src/components/order-tracker/index.ts";

export type { OrderTrackerVariants } from "../../../styles/src/components/order-tracker/index.ts";
