import type {
  ApprovalAnswer,
  ApprovalAnswers,
  ApprovalQuestion,
  ApprovalSettledStatus,
  ApprovalStatus,
} from "./types.ts";

/** Stands in for the answer to a question that nobody answered yet. */
export const NO_ANSWER: ApprovalAnswer = { values: [] };

/** Tells whether a status ends the flow, because there is an answer. */
export const isApprovalSettled = (status: ApprovalStatus): status is ApprovalSettledStatus =>
  status !== "pending" && status !== "submitting";

/** Tells whether an answer has a picked option or some own text. */
export const isApprovalAnswered = (answer: ApprovalAnswer | undefined): boolean =>
  !!answer && (answer.values.length > 0 || !!answer.custom?.trim());

/** Labels of the picked options and the own texts, in question order: a summary of the answers. */
export function approvalAnswerLabels(
  questions: readonly ApprovalQuestion[],
  answers: ApprovalAnswers,
): string[] {
  return questions.flatMap((question) => {
    const { values, custom } = answers[question.id] ?? NO_ANSWER;
    const picked = (question.options ?? []).filter((option) => values.includes(option.value));
    const labels = picked.map((option) => option.label);
    const text = custom?.trim();
    return text ? [...labels, text] : labels;
  });
}
