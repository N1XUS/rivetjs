import { OrderTrackerDetail, OrderTrackerHeader, OrderTrackerTitle } from "./header.tsx";
import type { OrderTrackerDetailProps, OrderTrackerHeaderProps, OrderTrackerTitleProps } from "./header.tsx";
import { OrderTrackerNote, OrderTrackerNotes, OrderTrackerNoteText, OrderTrackerNoteTime } from "./notes.tsx";
import type {
  OrderTrackerNoteProps,
  OrderTrackerNotesProps,
  OrderTrackerNoteTextProps,
  OrderTrackerNoteTimeProps,
} from "./notes.tsx";
import { OrderTrackerParcel, OrderTrackerRoad } from "./road.tsx";
import type { OrderTrackerParcelProps, OrderTrackerRoadProps } from "./road.tsx";
import { OrderTrackerRoot } from "./root.tsx";
import type { OrderTrackerRootProps } from "./root.tsx";
import { OrderTrackerStop, OrderTrackerStopLabel } from "./stop.tsx";
import type { OrderTrackerStopLabelProps, OrderTrackerStopProps } from "./stop.tsx";
import { OrderTrackerWindow } from "./window.tsx";
import type { OrderTrackerWindowProps } from "./window.tsx";

/** An order on its way: a parcel that rides from stop to stop, when it comes, and what has happened. */
export const OrderTracker = Object.assign(OrderTrackerRoot, {
  Root: OrderTrackerRoot,
  Header: OrderTrackerHeader,
  Title: OrderTrackerTitle,
  Detail: OrderTrackerDetail,
  Road: OrderTrackerRoad,
  Parcel: OrderTrackerParcel,
  Stop: OrderTrackerStop,
  StopLabel: OrderTrackerStopLabel,
  Window: OrderTrackerWindow,
  Notes: OrderTrackerNotes,
  Note: OrderTrackerNote,
  NoteTime: OrderTrackerNoteTime,
  NoteText: OrderTrackerNoteText,
});

/** The props of all parts by name, such as `OrderTracker["RootProps"]`. */
export type OrderTracker = {
  Props: OrderTrackerRootProps;
  RootProps: OrderTrackerRootProps;
  HeaderProps: OrderTrackerHeaderProps;
  TitleProps: OrderTrackerTitleProps;
  DetailProps: OrderTrackerDetailProps;
  RoadProps: OrderTrackerRoadProps;
  ParcelProps: OrderTrackerParcelProps;
  StopProps: OrderTrackerStopProps;
  StopLabelProps: OrderTrackerStopLabelProps;
  WindowProps: OrderTrackerWindowProps;
  NotesProps: OrderTrackerNotesProps;
  NoteProps: OrderTrackerNoteProps;
  NoteTimeProps: OrderTrackerNoteTimeProps;
  NoteTextProps: OrderTrackerNoteTextProps;
};

export { formatMoment, formatWindow } from "@rivetjs/cdk/order-tracker";
export type {
  OrderNote,
  OrderNoteView,
  OrderStatus,
  OrderStep,
  OrderWindow,
  OrderWindowEnds,
  TimePlace,
} from "@rivetjs/cdk/order-tracker";
export { orderTrackerVariants } from "../../../styles/src/components/order-tracker/index.ts";
export type { OrderTrackerVariants } from "../../../styles/src/components/order-tracker/index.ts";
export { useOrderTracker } from "./context.ts";
export type { OrderTrackerState } from "./context.ts";
export * from "./header.tsx";
export * from "./notes.tsx";
export * from "./road.tsx";
export * from "./root.tsx";
export type { OrderTrackerRootProps as OrderTrackerProps } from "./root.tsx";
export * from "./stop.tsx";
export * from "./window.tsx";
