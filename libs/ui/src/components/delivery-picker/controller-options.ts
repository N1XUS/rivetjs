import type { DeliveryPickerOptions } from "@rivetjs/cdk/delivery-picker";
import { decimalSign } from "@rivetjs/cdk/money";
import { untrack } from "@rivetjs/reactivity";

import type { DeliveryPickerLabels } from "./labels.ts";
import type { DeliveryPickerRootProps } from "./root.tsx";
import type { PlanProps, ViewState } from "./view-state.ts";

/** What the root holds and the picker reads or writes. */
interface OptionSources {
  /** The live props of the root, read at the moment they are needed. */
  props: Pick<DeliveryPickerRootProps, "isDisabled" | "isSilent" | "onChange" | "onChangeEnd"> & PlanProps;
  /** The choice and the plan of the shop. */
  state: ViewState;
  /** The words of the app, or ours. */
  words: DeliveryPickerLabels;
}

/** Connects the picker to the props of the root. Getters keep a live prop live, and an effect that calls the picker does not track them. */
export function createControllerOptions({ props, state, words }: OptionSources): DeliveryPickerOptions {
  const options: DeliveryPickerOptions = {
    words,
    get ways() {
      return untrack(() => props.ways);
    },
    get isFree() {
      return untrack(() => props.isFree);
    },
    get goal() {
      return untrack(() => props.goal);
    },
    get spent() {
      return untrack(() => props.spent);
    },
    get currency() {
      return untrack(state.currency);
    },
    get locale() {
      return untrack(state.locale);
    },
    get formatDay() {
      return untrack(() => props.formatDay);
    },
    get value() {
      return untrack(state.value);
    },
    get decimal() {
      return decimalSign(untrack(state.locale));
    },
    get isDisabled() {
      return untrack(() => props.isDisabled);
    },
    get isSilent() {
      return untrack(() => props.isSilent);
    },
    onValue: state.set,
    onChange: (value, price) => props.onChange?.(value, price),
    onChangeEnd: (value, price) => props.onChangeEnd?.(value, price),
  };
  return options;
}
