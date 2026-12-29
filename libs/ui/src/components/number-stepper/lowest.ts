import { committedValue, minValue, valueAfterSteps } from "@rivetjs/cdk/number";
import type { NumberFieldState } from "@rivetjs/cdk/number-field";

/** Whether nothing is there. An empty field counts as the lowest value. */
export const isLowest = (state: NumberFieldState): boolean => {
  const value = committedValue(state);
  return isNaN(value) || value <= (minValue(state) ?? 0);
};

/** Whether the next minus takes the thing away, one step above the lowest value. */
export const isLast = (state: NumberFieldState): boolean =>
  !isLowest(state) && valueAfterSteps(state, committedValue(state), -1) <= (minValue(state) ?? 0);
