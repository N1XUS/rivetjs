import {
  formatNumber,
  formattedValue,
  maxValue,
  minValue,
  valueAfterSteps,
  valueWords,
} from "@rivetjs/cdk/number";
import type { NumberFieldState } from "@rivetjs/cdk/number-field";

/** Writes a value as text. `null` stands for an empty field. */
export type NumberFormat = (value: number | null) => string;

/** The text of the display: by the `format` of the app, in words, or as a number. */
export const displayedText = (state: NumberFieldState | null, format: NumberFormat | undefined): string => {
  if (format) return format(state ? state.value() : null);
  return state ? (valueWords(state) ?? formattedValue(state)) : "";
};

/** How many values are looked at. More are too many, and long ranges have no words. */
const SAMPLED = 200;

/** How many texts are laid out. The font decides which is the widest in pixels, not the count of letters. */
const KEPT = 8;

/** The longest texts of a range whose values have words. They keep the stepper as wide as it will ever be. */
export const longestTexts = (state: NumberFieldState): string[] => {
  const to = maxValue(state) ?? Infinity;
  const texts = new Set<string>();
  let value = minValue(state) ?? 0;
  for (let i = 0; i < SAMPLED; i++) {
    texts.add(state.valueLabel?.(value) ?? formatNumber(state, value));
    const next = valueAfterSteps(state, value, 1);
    if (next <= value || next > to) break;
    value = next;
  }
  return [...texts].sort((a, b) => b.length - a.length).slice(0, KEPT);
};
