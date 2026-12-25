// `@rivetjs/cdk/delivery-picker`: a day, and a time or a place for a delivery, on columns as high as the day is dear. Rivet-authored.
// Spec: docs/design/specs/2026-12-24-shop-components-design.md.
export { attachDeliveryPicker } from "./attach.ts";
export type { DeliveryPickerController, DeliveryPickerOptions } from "./attach.ts";
export {
  deliveryDates,
  deliveryOption,
  deliveryPrice,
  deliveryView,
  isDeliveryFree,
  isDeliveryOpen,
  isEvenDelivery,
  optionColumns,
  resolveDelivery,
} from "./plan.ts";
export type {
  DeliveryDay,
  DeliveryDayView,
  DeliveryOption,
  DeliveryOptionView,
  DeliveryPlan,
  DeliveryPrices,
  DeliveryValue,
  DeliveryView,
  DeliveryWay,
  DeliveryWords,
} from "./plan.ts";
