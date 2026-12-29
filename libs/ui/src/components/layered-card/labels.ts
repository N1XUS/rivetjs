/** The words of the card, to replace with those of your language. */
export interface LayeredCardLabels {
  /** The button for keyboards and screen readers. @default "Refresh" */
  refresh: string;
  /** Announced when the loading starts. @default "Refreshing" */
  refreshing: string;
  /** Announced when it is done. @default "Updated" */
  updated: string;
  /** The name of the button `LayeredCard.Close`. @default "Show the card" */
  show: string;
}

export const DEFAULT_LABELS: LayeredCardLabels = {
  refresh: "Refresh",
  refreshing: "Refreshing",
  updated: "Updated",
  show: "Show the card",
};
