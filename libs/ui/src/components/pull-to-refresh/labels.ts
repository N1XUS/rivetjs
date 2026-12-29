/** The words of the component, to replace with those of your language. */
export interface PullToRefreshLabels {
  /** The button for keyboards and screen readers. */
  refresh: string;
  /** Announced to screen readers when loading starts. */
  refreshing: string;
  /** Announced to screen readers when it is done. */
  updated: string;
}

export const DEFAULT_LABELS: PullToRefreshLabels = {
  refresh: "Refresh",
  refreshing: "Refreshing",
  updated: "Updated",
};
