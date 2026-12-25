// `@rivetjs/cdk/order-tracker`: an order on its way, with a window that gets narrower the closer the parcel is. Rivet-authored. Spec:
// docs/design/specs/2026-12-24-shop-components-design.md.
export { attachOrderTracker, type OrderTrackerController } from "./attach.ts";
export { formatMoment, formatWindow, windowAxis } from "./times.ts";
export type { AxisMark, OrderTime, OrderWindow, TimeFormat, WindowAxis } from "./times.ts";
export { orderView } from "./view.ts";
export type { OrderNote, OrderNoteView, OrderState, OrderStatus, OrderStep, OrderView } from "./view.ts";
