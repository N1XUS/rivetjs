/** The words of the component, to replace with those of your language. */
export interface ContextMeterLabels {
  /** Heads the panel while there is enough room. */
  title: string;
  /** Heads the panel from `warnAt` on, in place of `title`. */
  nearlyFull: string;
  /** Names the row for the room that is left. */
  free: string;
  /** Says how much of the memory is used, beside the title. */
  used: (used: string, limit: string) => string;
  /** Says how many tokens are left before the cleanup. */
  untilCleanup: (left: string) => string;
  /** Shown when there is nothing left before the cleanup. */
  cleanupDue: string;
  /** Shown as long as a cleanup is running. */
  cleaning: string;
  /** Says for a moment what the cleanup gave back. */
  freed: (freed: string) => string;
  /** On the button that starts a cleanup now. */
  cleanup: string;
  /** Names the button that takes an item out. */
  remove: (name: string) => string;
  /** What a screen reader hears on the button that opens the panel. */
  trigger: (percent: string) => string;
}

export const DEFAULT_LABELS: ContextMeterLabels = {
  title: "Plenty of room",
  nearlyFull: "Nearly full",
  free: "Free",
  used: (used, limit) => `${used} of ${limit}`,
  untilCleanup: (left) => `${left} until cleanup`,
  cleanupDue: "Cleanup starts",
  cleaning: "Cleaning up",
  freed: (freed) => `${freed} freed`,
  cleanup: "Clean up",
  remove: (name) => `Take out ${name}`,
  trigger: (percent) => `Space used: ${percent}`,
};
