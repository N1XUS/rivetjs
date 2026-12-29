import type { PriceRangeController, PriceRangeOptions } from "@rivetjs/cdk/price-range";
import type { Signal } from "@rivetjs/reactivity";

import type { PriceRangeContextValue, PriceRangeEnd } from "./context.ts";
import type { RangeState } from "./range-state.ts";
import type { PriceRangeRootProps } from "./root.tsx";

/** What the root holds and the controller reads or writes. */
interface ControllerSources extends Pick<PriceRangeContextValue, "label" | "money"> {
  /** The live props of the root, read at the moment they are needed. */
  props: Omit<PriceRangeRootProps, "children">;
  /** The range and the scale it is on. */
  state: RangeState;
  /** What a finger holds, for the bubbles on the handles. */
  held: Signal<PriceRangeEnd | "both" | null>;
  /** The behaviour, if it is attached already. */
  attached: () => PriceRangeController | undefined;
}

/** Connects the controller to the props and signals of the root. Getters keep a live prop live. */
export function createControllerOptions(sources: ControllerSources): PriceRangeOptions {
  const { attached, held, label, money, props, state } = sources;
  const options: PriceRangeOptions = {
    get values() {
      return props.values;
    },
    get counts() {
      return props.counts;
    },
    get min() {
      return state.scale().min;
    },
    get max() {
      return state.scale().max;
    },
    get step() {
      return state.scale().step;
    },
    get value() {
      return state.value();
    },
    get form() {
      return props.form;
    },
    get count() {
      return props.count;
    },
    get currency() {
      return money().currency;
    },
    get locale() {
      return money().locale;
    },
    get isDisabled() {
      return props.isDisabled;
    },
    get isSilent() {
      return props.isSilent;
    },
    get emptyText() {
      return label("empty");
    },
    openText: (max) => label("open")(max),
    showText: (count) => label("show")(count),
    valueText: (end, price) => price ?? label(end === "from" ? "noLowerLimit" : "noUpperLimit"),
    onChange(next) {
      state.set(next);
      props.onChange?.(next);
    },
    onChangeEnd(next) {
      props.onChangeEnd?.(next);
      // Whoever holds the range may have refused it.
      attached()?.show(state.value());
    },
    onCountChange: (count) => props.onCountChange?.(count),
    onHold: (ends) => held.set(ends),
  };
  return options;
}
