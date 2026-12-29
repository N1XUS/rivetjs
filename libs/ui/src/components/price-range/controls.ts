import { formatMoney } from "@rivetjs/cdk/money";
import { endsOf } from "@rivetjs/cdk/price-range";

import type { PriceRangeContextValue, PriceRangeState } from "./context.ts";
import type { RangeDriver } from "./range-driver.ts";
import type { RangeState } from "./range-state.ts";

/** What the controls read and what they act on. */
interface ControlSources extends Pick<PriceRangeContextValue, "label" | "money"> {
  /** The range, its scale and its products. */
  state: RangeState;
  /** Does something with the behaviour. */
  drive: RangeDriver["drive"];
}

/** Makes what `usePriceRange()` gives: the range as numbers and as text, and what can be done with it. */
export function createControls({ drive, label, money, state }: ControlSources): PriceRangeState {
  /** Writes one end of the range with its currency, for people. */
  const textOf = (end: 0 | 1): string => {
    const scale = state.scale();
    const price = endsOf(state.value(), scale)[end];
    const text = formatMoney(Math.min(price, scale.max), { ...money(), trimZeros: true });
    return end && price >= scale.max ? label("open")(text) : text;
  };
  const controls: PriceRangeState = {
    value: state.value,
    from: () => textOf(0),
    to: () => textOf(1),
    count: state.count,
    isEmpty: () => !state.count(),
    isFull: () => state.value().every((price) => price === null),
    clear: () => drive((range) => range.clear()),
    nearest: () => drive((range) => range.nearest()),
  };
  return controls;
}
