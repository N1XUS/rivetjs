// `@rivetjs/cdk/approval`: the state behind a card that asks a person before an agent goes on.
export { approvalAnswerLabels, isApprovalAnswered, isApprovalSettled } from "./answers.ts";
export { createApproval } from "./create-approval.tsx";
export type {
  Approval,
  ApprovalAction,
  ApprovalAnswer,
  ApprovalAnswers,
  ApprovalOption,
  ApprovalOptions,
  ApprovalQuestion,
  ApprovalSettledStatus,
  ApprovalStatus,
} from "./types.ts";
