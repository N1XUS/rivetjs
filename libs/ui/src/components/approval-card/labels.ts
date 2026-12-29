import type { ApprovalSettledStatus } from "@rivetjs/cdk/approval";

/** The words of the card, to replace with those of your language. */
export interface ApprovalCardLabels {
  /** Title of a card that has neither a `title` nor `questions`. @default "Approval required" */
  title: string;
  /** On the button that takes the answer back. @default "Undo" */
  undo: string;
  /** On the button that says no. @default "Reject" */
  reject: string;
  /** On the button that asks for changes first. @default "Request changes" */
  requestChanges: string;
  /** On the button to the question before. @default "Back" */
  back: string;
  /** On the button to the following question. @default "Next" */
  next: string;
  /** Names the close button for screen readers. @default "Dismiss" */
  dismiss: string;
  /** Own answer field of a question without `customPlaceholder`. @default "Something else" */
  custom: string;
  /** Says which question is shown, and of how many. @default (step, total) => `${step} of ${total}` */
  step: (step: number, total: number) => string;
  /** Shown when an action failed; a function gets the reason. @default "That did not work. Please try again." */
  error: string | ((error: unknown) => string);
  /** Heads the card after a yes. @default "Approved" */
  approved: string;
  /** Heads the card after a no. @default "Rejected" */
  rejected: string;
  /** Heads the card after a wish for changes. @default "Changes requested" */
  changesRequested: string;
  /** Heads the card after its questions. @default "Answered" */
  answered: string;
}

export const DEFAULT_LABELS: ApprovalCardLabels = {
  title: "Approval required",
  undo: "Undo",
  reject: "Reject",
  requestChanges: "Request changes",
  back: "Back",
  next: "Next",
  dismiss: "Dismiss",
  custom: "Something else",
  step: (step, total) => `${step} of ${total}`,
  error: "That did not work. Please try again.",
  approved: "Approved",
  rejected: "Rejected",
  changesRequested: "Changes requested",
  answered: "Answered",
};

/** Which label says what the answer was. */
export const STATUS_LABEL = {
  approved: "approved",
  rejected: "rejected",
  "changes-requested": "changesRequested",
  answered: "answered",
} as const satisfies Record<ApprovalSettledStatus, keyof ApprovalCardLabels>;
