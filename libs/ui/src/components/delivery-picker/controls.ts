import type { DeliveryPickerController, DeliveryView } from "@rivetjs/cdk/delivery-picker";

import type { DeliveryPickerState } from "./context.ts";

/** Makes what `useDeliveryPicker()` gives: the choice, what it costs, and the ways to choose. */
export function createControls(
  view: () => DeliveryView,
  controller: () => DeliveryPickerController | undefined,
): DeliveryPickerState {
  const controls: DeliveryPickerState = {
    value: () => view().value,
    price: () => view().price,
    cost: () => view().cost,
    summary: () => view().summary,
    days: () => view().days,
    options: () => view().options.filter((option) => option !== null),
    isFree: () => view().isFree,
    chooseWay: (way) => controller()?.chooseWay(way),
    chooseDay: (date) => controller()?.chooseDay(date),
    chooseOption: (option) => controller()?.chooseOption(option),
  };
  return controls;
}
