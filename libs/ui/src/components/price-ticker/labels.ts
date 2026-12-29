/** The words of the component, to replace with those of your language. */
export interface PriceTickerLabels {
  /** Name of the list for screen readers. */
  list: string;
  /** Name of the button that stops the prices. */
  pause: string;
}

export const DEFAULT_LABELS: PriceTickerLabels = { list: "Prices", pause: "Pause" };
