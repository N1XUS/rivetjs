// Approval: the state behind a card that asks a person before an agent goes on. Two shapes on one flow:
// - permission: approve, reject or request changes;
// - questions: one question per step, answers (single, multiple, own text), then submit.
// Spec: docs/design/specs/2026-12-23-voice-components-design.md. The look is `@rivetjs/ui/approval-card`.
//
// DOM contract (whoever renders the flow writes it):
//   root `[data-approval]` (`tabIndex={-1}`, a labelled group: takes focus when the flow settles)
//   └ question `[data-approval-question="<id>"]`, inside it `[data-approval-focus]` (`tabIndex={-1}`, its title)
// Every question may stay in the DOM: keep the ones that are not current `inert`.
import { batch, getOwner, onCleanup, signal, untrack, type Signal } from "@rivetjs/reactivity";
import { moveFocus } from "../gestures/focus.ts";
import { controllable, setControlledValue } from "../interactions/controllable.ts";
import { getInteractionModality } from "../interactions/focus-visible.tsx";

/** One answer to pick. */
export interface ApprovalOption {
  value: string;
  label: string;
  /** One line under the label. */
  description?: string;
  /** Shown, but cannot be picked. */
  disabled?: boolean;
}

export interface ApprovalQuestion {
  /** Key of the answer in `ApprovalAnswers`. */
  id: string;
  title: string;
  description?: string;
  options?: readonly ApprovalOption[];
  /** More than one option can be picked. @default false */
  multiple?: boolean;
  /** Go to the next question shortly after an option is picked, except with the keyboard (single choice, never on the last question). @default true */
  autoAdvance?: boolean;
  /** Offer a field for an answer that is not in the list. @default false */
  allowCustom?: boolean;
  /** Placeholder and accessible name of that field. */
  customPlaceholder?: string;
}

export interface ApprovalAnswer {
  /** Values of the picked options. */
  readonly values: readonly string[];
  /** The person's own text (`allowCustom`). */
  readonly custom?: string;
}

/** Answers by question id. */
export type ApprovalAnswers = Readonly<Record<string, ApprovalAnswer>>;

export type ApprovalStatus = "pending" | "submitting" | "approved" | "rejected" | "changes-requested" | "answered";
/** A status that ends the flow. */
export type ApprovalSettledStatus = Exclude<ApprovalStatus, "pending" | "submitting">;
/** What the person pressed. */
export type ApprovalAction = "approve" | "reject" | "request-changes" | "submit";

export interface ApprovalOptions {
  questions?: readonly ApprovalQuestion[] | (() => readonly ApprovalQuestion[] | undefined);
  /** Controlled status: a value, an accessor or a two-way Signal. */
  status?: ApprovalStatus | Signal<ApprovalStatus> | (() => ApprovalStatus);
  /** @default "pending" */
  defaultStatus?: ApprovalStatus;
  onStatusChange?: (status: ApprovalStatus) => void;
  answers?: ApprovalAnswers | Signal<ApprovalAnswers> | (() => ApprovalAnswers);
  /** @default {} */
  defaultAnswers?: ApprovalAnswers;
  onAnswersChange?: (answers: ApprovalAnswers) => void;
  /** Index of the shown question, from 0. */
  step?: number | Signal<number> | (() => number);
  /** @default 0 */
  defaultStep?: number;
  onStepChange?: (step: number) => void;
  /** Pause between a choice and the next question, in ms. @default 240 */
  autoAdvanceDelay?: number;
  /** A returned promise keeps the flow `"submitting"`; a rejection brings it back to `"pending"` with `error()` set. */
  onSubmit?: (answers: ApprovalAnswers) => unknown;
  onApprove?: () => unknown;
  onReject?: () => unknown;
  onRequestChanges?: () => unknown;
  /** Text for screen readers, spoken once when the flow settles in the browser. */
  announceStatus?: (status: ApprovalSettledStatus) => string;
  /** Text for screen readers when an action fails. */
  announceError?: (error: unknown) => string;
}

export interface Approval {
  /** `"submitting"` also while a handler's promise is open. */
  status(): ApprovalStatus;
  isSubmitting(): boolean;
  isSettled(): boolean;
  /** The action whose promise is open. */
  action(): ApprovalAction | null;
  /** Reason of the last rejected promise; `undefined` after the next action or answer. */
  error(): unknown;
  questions(): readonly ApprovalQuestion[];
  /** Index of the shown question. */
  step(): number;
  /** The shown question. */
  question(): ApprovalQuestion | undefined;
  isLastStep(): boolean;
  answers(): ApprovalAnswers;
  answer(id: string): ApprovalAnswer;
  /** The question has a picked option or some own text. */
  isAnswered(id: string): boolean;
  /** Pick options. Single choice: the first value replaces the own text, and a choice not made with the keyboard goes on to the next question. */
  choose(id: string, values: readonly string[]): void;
  /** Write the own text. Single choice: it replaces the picked option. */
  write(id: string, text: string): void;
  goTo(step: number): void;
  back(): void;
  /** Next question, or submit on the last one. Does nothing until the shown question is answered. */
  next(): void;
  /** Submit every answer. With an open question: shows that question. */
  submit(): void;
  approve(): void;
  reject(): void;
  requestChanges(): void;
  /**
   * Run in a client effect with the root element: when the step or the status changes while focus is inside the root, focus
   * moves to the new question's title, or to the root once settled. Speaks results and errors (`announceStatus`, `announceError`).
   */
  follow(root: HTMLElement | undefined): void;
}

const NO_QUESTIONS: readonly ApprovalQuestion[] = [];
const NO_ANSWER: ApprovalAnswer = { values: [] };
const RESULT: Record<ApprovalAction, ApprovalSettledStatus> = {
  approve: "approved",
  reject: "rejected",
  "request-changes": "changes-requested",
  submit: "answered",
};
const ignore = (): void => {};

export const isApprovalSettled = (status: ApprovalStatus): status is ApprovalSettledStatus => status !== "pending" && status !== "submitting";

export const isApprovalAnswered = (answer: ApprovalAnswer | undefined): boolean => !!answer && (answer.values.length > 0 || !!answer.custom?.trim());

/** Labels of the picked options and the own texts, in question order: a summary of the answers. */
export function approvalAnswerLabels(questions: readonly ApprovalQuestion[], answers: ApprovalAnswers): string[] {
  return questions.flatMap((question) => {
    const answer = answers[question.id] ?? NO_ANSWER;
    const picked = (question.options ?? []).filter((option) => answer.values.includes(option.value)).map((option) => option.label);
    const custom = answer.custom?.trim();
    return custom ? [...picked, custom] : picked;
  });
}

/** Loads the live announcer with the first message. */
const speak = (message: string, assertiveness: "polite" | "assertive"): void => void import("./speak.ts").then((m) => m.speak(message, assertiveness));

/** Creates the flow. Call it in a component body: its timer ends with the owner. */
export function createApproval(options: ApprovalOptions = {}): Approval {
  // A fixed status without a handler is a settled card in a history, not a mistake: no read-only warning.
  const statusState = controllable<ApprovalStatus>(options.status, options.defaultStatus ?? "pending", options.onStatusChange ?? ignore);
  const answersState = controllable<ApprovalAnswers>(options.answers, options.defaultAnswers ?? {}, options.onAnswersChange ?? ignore);
  const stepState = controllable<number>(options.step, options.defaultStep ?? 0, options.onStepChange ?? ignore);
  const action = signal<ApprovalAction | null>(null);
  const error = signal<unknown>(undefined);
  const delay = options.autoAdvanceDelay ?? 240;

  let timer: ReturnType<typeof setTimeout> | undefined;
  let run = 0;
  let root: HTMLElement | undefined;
  /** Focus was inside the root when the last action started. */
  let held = false;

  const status = (): ApprovalStatus => {
    const value = statusState.value();
    return value === "pending" && action() !== null ? "submitting" : value;
  };
  const isSettled = (): boolean => isApprovalSettled(status());
  const isSubmitting = (): boolean => status() === "submitting";
  const isLocked = (): boolean => untrack(status) !== "pending";
  const questions = (): readonly ApprovalQuestion[] => (typeof options.questions === "function" ? options.questions() : options.questions) ?? NO_QUESTIONS;
  const step = (): number => Math.max(0, Math.min(stepState.value(), questions().length - 1));
  const question = (): ApprovalQuestion | undefined => questions()[step()];
  const isLastStep = (): boolean => step() >= questions().length - 1;
  const answer = (id: string): ApprovalAnswer => answersState.value()[id] ?? NO_ANSWER;
  const isAnswered = (id: string): boolean => isApprovalAnswered(answer(id));

  const hasFocus = (): boolean => !!root && root.contains(document.activeElement);
  const stopTimer = (): void => clearTimeout(timer);

  const goTo = (next: number): void => {
    stopTimer();
    const target = untrack(() => Math.max(0, Math.min(next, questions().length - 1)));
    if (isLocked() || target === untrack(step)) return;
    held = hasFocus();
    setControlledValue(stepState, target);
  };

  const setAnswer = (id: string, next: ApprovalAnswer): void => {
    stopTimer();
    error.set(undefined);
    setControlledValue(answersState, (answers) => ({ ...answers, [id]: next }));
  };

  const perform = (kind: ApprovalAction, handler: (() => unknown) | undefined): void => {
    stopTimer();
    if (isLocked()) return;
    error.set(undefined);
    held = hasFocus();
    const settle = (): void =>
      batch(() => {
        action.set(null);
        // The handler may have moved the caller's own status already.
        if (!isApprovalSettled(untrack(statusState.value))) setControlledValue(statusState, RESULT[kind]);
      });
    const work = untrack(() => handler?.()) as PromiseLike<unknown> | undefined;
    if (typeof work?.then !== "function") return settle();
    const current = ++run;
    action.set(kind);
    work.then(
      () => {
        if (current === run) settle();
      },
      (reason: unknown) => {
        if (current !== run) return;
        held = false;
        batch(() => {
          action.set(null);
          error.set(reason ?? new Error("The action failed."));
        });
      },
    );
  };

  const submit = (): void => {
    const all = untrack(questions);
    const open = all.findIndex((item) => !untrack(() => isAnswered(item.id)));
    if (open !== -1) return goTo(open);
    const answers = untrack(() => Object.fromEntries(all.map((item) => [item.id, answer(item.id)])));
    perform("submit", () => options.onSubmit?.(answers));
  };

  const next = (): void => {
    const shown = untrack(question);
    if (!shown || !untrack(() => isAnswered(shown.id))) return;
    if (untrack(isLastStep)) submit();
    else goTo(untrack(step) + 1);
  };

  if (getOwner())
    onCleanup(() => {
      stopTimer();
      // A promise that is still open has no flow to settle.
      run++;
    });

  let shownStep = untrack(step);
  let shownStatus = untrack(status);
  let shownError: unknown;

  return {
    status,
    isSubmitting,
    isSettled,
    action,
    error,
    questions,
    step,
    question,
    isLastStep,
    answers: () => answersState.value(),
    answer,
    isAnswered,
    choose(id, values) {
      const target = untrack(questions).find((item) => item.id === id);
      if (!target || isLocked()) return;
      if (target.multiple) return setAnswer(id, { ...untrack(() => answer(id)), values: [...values] });
      setAnswer(id, { values: values.slice(0, 1) });
      // Arrow keys pick on every press, so a choice made with the keyboard waits for Next. A label click counts as "virtual".
      if (target.autoAdvance === false || !values.length || untrack(isLastStep) || getInteractionModality() === "keyboard") return;
      timer = setTimeout(() => {
        if (untrack(question)?.id === id) next();
      }, delay);
    },
    write(id, text) {
      const target = untrack(questions).find((item) => item.id === id);
      if (!target || isLocked()) return;
      const values = target.multiple || !text.trim() ? untrack(() => answer(id)).values : [];
      setAnswer(id, { values, custom: text });
    },
    goTo,
    back: () => goTo(untrack(step) - 1),
    next,
    submit,
    approve: () => perform("approve", options.onApprove),
    reject: () => perform("reject", options.onReject),
    requestChanges: () => perform("request-changes", options.onRequestChanges),
    follow(element) {
      root = element;
      const nowStep = step();
      const nowStatus = status();
      const nowError = error();
      const wasSettled = isApprovalSettled(shownStatus);
      const settled = isApprovalSettled(nowStatus);
      const moved = nowStep !== shownStep || settled !== wasSettled;
      if (nowError !== undefined && nowError !== shownError && options.announceError) speak(options.announceError(nowError), "assertive");
      if (settled && nowStatus !== shownStatus && options.announceStatus) speak(options.announceStatus(nowStatus), "polite");
      shownStep = nowStep;
      shownStatus = nowStatus;
      shownError = nowError;
      if (!moved || !element || !(held || hasFocus())) return;
      held = false;
      const id = settled ? undefined : untrack(question)?.id;
      // After this flush: the new question has lost `inert` by then.
      queueMicrotask(() => {
        const active = document.activeElement;
        if (active && active !== document.body && !element.contains(active)) return;
        const shown =
          id === undefined
            ? undefined
            : [...element.querySelectorAll<HTMLElement>("[data-approval-question]")].find((el) => el.dataset.approvalQuestion === id);
        moveFocus(shown?.querySelector<HTMLElement>("[data-approval-focus]") ?? shown ?? element);
      });
    },
  };
}
