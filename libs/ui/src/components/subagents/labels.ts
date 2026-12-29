import type { SubagentStatus } from "./status.ts";

/** The words of the card. Each one that is missing stays English. */
export interface SubagentsLabels {
  /** Head before the first one has begun. @default "Helpers are ready" */
  pending: string;
  /** Head as long as one of them works. @default "Helpers at work" */
  running: string;
  /** Head when one of them waits or has failed and no other works. @default "Needs you" */
  attention: string;
  /** Head when each one of them is done. @default "Helpers finished" */
  done: string;
  /** How many of them are done, at the end of the head. @default "2 of 3" */
  count: (done: number, total: number) => string;
  /** On the button at a helper that failed. @default "Try again" */
  retry: string;
  /** Words of a helper without a `detail`. @default "Not started", "Working", "Waiting for you", "Done", "Failed" */
  statuses: Record<SubagentStatus, string>;
}

export const DEFAULT_LABELS: SubagentsLabels = {
  pending: "Helpers are ready",
  running: "Helpers at work",
  attention: "Needs you",
  done: "Helpers finished",
  count: (done, total) => `${done} of ${total}`,
  retry: "Try again",
  statuses: {
    pending: "Not started",
    running: "Working",
    waiting: "Waiting for you",
    done: "Done",
    failed: "Failed",
  },
};
