import type { Signal } from "@rivetjs/reactivity";

/** One answer to pick for a question. */
export interface ApprovalOption {
  /** Stands for the option in an answer, and tells it from the others. */
  value: string;
  /** What a person reads on the option. */
  label: string;
  /** One line under the label that explains it. */
  description?: string;
  /** Shows the option, but keeps people from picking it. */
  disabled?: boolean;
}

/** One question the agent needs an answer to. */
export interface ApprovalQuestion {
  /** Key of the answer in `ApprovalAnswers`, and tells the questions apart. */
  id: string;
  /** What the agent wants to know, as a sentence. */
  title: string;
  /** One line under the title that explains more. */
  description?: string;
  /** What can be picked. Leave it out for a question with own text only. */
  options?: readonly ApprovalOption[];
  /** Allows more than one option to be picked. @default false */
  multiple?: boolean;
  /**
   * Goes to the next question shortly after an option is picked. Never for a choice made with the keyboard, for `multiple`, or on
   * the last question. @default true
   */
  autoAdvance?: boolean;
  /** Offers a field for an answer that is not in the list. @default false */
  allowCustom?: boolean;
  /** Placeholder and accessible name of that field. */
  customPlaceholder?: string;
}

/** What a person answered to one question. */
export interface ApprovalAnswer {
  /** Values of the picked options, empty when there is only own text. */
  readonly values: readonly string[];
  /** The person's own text, when `allowCustom` offers the field. */
  readonly custom?: string;
}

/** All answers, by the id of their question. */
export type ApprovalAnswers = Readonly<Record<string, ApprovalAnswer>>;

/** Where the card stands: it asks, waits for the app, or has an answer. */
export type ApprovalStatus =
  "pending" | "submitting" | "approved" | "rejected" | "changes-requested" | "answered";

/** A status that ends the flow, because there is an answer. */
export type ApprovalSettledStatus = Exclude<ApprovalStatus, "pending" | "submitting">;

/** What the person pressed to give the answer. */
export type ApprovalAction = "approve" | "reject" | "request-changes" | "submit";

/** What an app passes to `createApproval` to ask and to act on the answer. */
export interface ApprovalOptions {
  /** Asks these questions, one per step. Without them the flow asks for permission. */
  questions?: readonly ApprovalQuestion[] | (() => readonly ApprovalQuestion[] | undefined);
  /** Controlled status: a value, an accessor or a two-way Signal. */
  status?: ApprovalStatus | Signal<ApprovalStatus> | (() => ApprovalStatus);
  /** The status to start with when the flow holds it. @default "pending" */
  defaultStatus?: ApprovalStatus;
  /** Called with every new status, also when it is controlled. */
  onStatusChange?: (status: ApprovalStatus) => void;
  /** Controlled answers: a value, an accessor or a two-way Signal. */
  answers?: ApprovalAnswers | Signal<ApprovalAnswers> | (() => ApprovalAnswers);
  /** The answers to start with when the flow holds them. @default {} */
  defaultAnswers?: ApprovalAnswers;
  /** Called with all answers each time one of them changes. */
  onAnswersChange?: (answers: ApprovalAnswers) => void;
  /** Controlled index of the shown question, from 0: a value, an accessor or a two-way Signal. */
  step?: number | Signal<number> | (() => number);
  /** The question to start with when the flow holds the step. @default 0 */
  defaultStep?: number;
  /** Called when another question is shown, with its index. */
  onStepChange?: (step: number) => void;
  /** Pause between a choice and the next question, in ms. @default 240 */
  autoAdvanceDelay?: number;
  /** A returned promise keeps the flow `"submitting"`; a rejection brings it back to `"pending"` with `error()` set. */
  onSubmit?: (answers: ApprovalAnswers) => unknown;
  /** Gets what `approve(detail)` was called with, so one card can offer more than one yes ("Allow once", "Always allow"). */
  onApprove?: (detail?: unknown) => unknown;
  /** Called when the person says no. May return a promise, as `onSubmit`. */
  onReject?: () => unknown;
  /** Called when the person wants something changed first. May return a promise, as `onSubmit`. */
  onRequestChanges?: () => unknown;
  /** Called by `undo()`. A returned promise is waited for; a rejection leaves the card as it was, with `error()` set. */
  onUndo?: (status: ApprovalSettledStatus) => unknown;
  /** Text for screen readers, spoken once when the flow settles in the browser. */
  announceStatus?: (status: ApprovalSettledStatus) => string;
  /** Text for screen readers, spoken once when an action fails. */
  announceError?: (error: unknown) => string;
}

/** The flow: what a card reads to draw itself, and what its buttons call. */
export interface Approval {
  /** Where the card stands; `"submitting"` also while a handler's promise is open. */
  status(): ApprovalStatus;
  /** Whether the app is still working on the answer. */
  isSubmitting(): boolean;
  /** Whether there is an answer that ended the flow. */
  isSettled(): boolean;
  /** The action whose promise is open, `null` without one. */
  action(): ApprovalAction | null;
  /** What the last `approve(detail)` was called with. */
  actionDetail(): unknown;
  /** Reason of the last rejected promise; `undefined` after the next action or answer. */
  error(): unknown;
  /** The questions in their order, empty when the flow asks for permission. */
  questions(): readonly ApprovalQuestion[];
  /** Index of the shown question, from 0. */
  step(): number;
  /** The question that is shown right now. */
  question(): ApprovalQuestion | undefined;
  /** Whether the shown question is the last one, so that Next submits. */
  isLastStep(): boolean;
  /** All answers given so far, by question id. */
  answers(): ApprovalAnswers;
  /** The answer to one question, empty when there is none yet. */
  answer(id: string): ApprovalAnswer;
  /** Whether the question has a picked option or some own text. */
  isAnswered(id: string): boolean;
  /**
   * Picks options. Single choice: the first value replaces the own text, and a choice not made with the keyboard goes on to the
   * next question.
   */
  choose(id: string, values: readonly string[]): void;
  /** Writes the own text. Single choice: it replaces the picked option. */
  write(id: string, text: string): void;
  /** Shows the question at this index, or the nearest one there is. */
  goTo(step: number): void;
  /** Shows the question before this one. */
  back(): void;
  /** Shows the next question, or submits on the last one. Does nothing until the shown question is answered. */
  next(): void;
  /** Submits every answer. With an open question: shows that question. */
  submit(): void;
  /** Says yes. `detail` tells `onApprove` which yes it was. */
  approve(detail?: unknown): void;
  /** Says no and calls `onReject`. */
  reject(): void;
  /** Asks for changes first and calls `onRequestChanges`. */
  requestChanges(): void;
  /** Runs the action that failed once more. */
  retry(): void;
  /** Goes from settled back to asking, with the answers kept. */
  undo(): void;
  /**
   * Run in a client effect with the root element: when the step or the status changes while focus is inside the root, focus
   * moves to the new question's title, or to the root once settled. Speaks results and errors (`announceStatus`, `announceError`).
   */
  follow(root: HTMLElement | undefined): void;
}
