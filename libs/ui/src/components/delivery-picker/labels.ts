import type { DeliveryWords } from "@rivetjs/cdk/delivery-picker";

import type { PlanProps } from "./view-state.ts";

/** The words of the component, to replace with those of your language. */
export interface DeliveryPickerLabels extends DeliveryWords {
  /** Names the group of ways for a screen reader. */
  ways: string;
  /** Names the group of days for a screen reader. */
  days: string;
  /** Names the group of times or places for a screen reader. */
  options: string;
}

const DEFAULT_LABELS: Required<DeliveryPickerLabels> = {
  ways: "Way of delivery",
  days: "Day",
  options: "Time or place",
  included: "Included",
  full: "Full",
  free: "Free",
  freeDay: "Free",
  day: (date, price) => (price === null ? `${date}, no delivery` : `${date}, ${price}`),
  summary: (date, option) => (option ? `${date}, ${option}` : date),
  goalLeft: (amount) => `${amount} to free delivery`,
  goalReached: "Delivery is on us",
  closed: "–",
  said: (summary, cost) => `${summary}, ${cost}`,
};

/** Finds a word: that of the app, or ours. A free day takes the word for a free price when it has none of its own. */
const wordOf = (
  labels: Partial<DeliveryPickerLabels> | undefined,
  key: keyof DeliveryPickerLabels,
): unknown => {
  const given = key === "freeDay" ? (labels?.freeDay ?? labels?.free) : labels?.[key];
  return given ?? DEFAULT_LABELS[key];
};

/** Makes the words for the picker. Each one is looked up when it is read, so changed labels count at once. */
export function createWords(props: Pick<PlanProps, "labels">): DeliveryPickerLabels {
  const words = {} as DeliveryPickerLabels;
  for (const key of Object.keys(DEFAULT_LABELS) as (keyof DeliveryPickerLabels)[])
    Object.defineProperty(words, key, { enumerable: true, get: () => wordOf(props.labels, key) });
  return words;
}
