/** The words of the plan, to replace with those of your language. */
export interface AgentPlanLabels {
  /** Header text while the plan runs. @default (done, total) => `${done} of ${total}` */
  progress: (done: number, total: number) => string;
  /** Names the progress bar for screen readers. @default "Plan progress" */
  progressBar: string;
  /** Header text while a step waits or has failed. @default "Needs you" */
  attention: string;
  /** On the button that runs a failed step again. @default "Retry" */
  retry: string;
  /** Read out for a step that has not begun. @default "Not started" */
  pending: string;
  /** Read out for a step that is being worked on. @default "Running" */
  running: string;
  /** Read out for a step that needs a person. @default "Waiting for you" */
  waiting: string;
  /** Read out for a finished step, and shown in the header at the end. @default "Done" */
  done: string;
  /** Read out for a step that went wrong. @default "Failed" */
  failed: string;
}

export const DEFAULT_LABELS: AgentPlanLabels = {
  progress: (done, total) => `${done} of ${total}`,
  progressBar: "Plan progress",
  attention: "Needs you",
  retry: "Retry",
  pending: "Not started",
  running: "Running",
  waiting: "Waiting for you",
  done: "Done",
  failed: "Failed",
};
