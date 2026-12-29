import { getOwner, onCleanup, untrack } from "@rivetjs/reactivity";

import { controllable, setControlledValue } from "../interactions/controllable.ts";
import { getInteractionModality } from "../interactions/focus-visible.tsx";
import { isApprovalAnswered, isApprovalSettled, NO_ANSWER } from "./answers.ts";
import { createDecision } from "./decision.tsx";
import { createFollower } from "./follow.ts";
import type {
  Approval,
  ApprovalAnswer,
  ApprovalAnswers,
  ApprovalOptions,
  ApprovalQuestion,
} from "./types.ts";

/** Pause between a choice and the next question, long enough to see the choice. */
const ADVANCE_DELAY = 240;
const NO_QUESTIONS: readonly ApprovalQuestion[] = [];
/** Takes the place of a missing change handler: a fixed value without one is a card in a history, not a mistake. */
const ignore = (): void => {};

/** Creates the flow. Call it in a component body: its timer ends with the owner. */
export function createApproval(options: ApprovalOptions = {}): Approval {
  const { answersState, stepState } = createStates(options);
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Forgets that the next question was about to come by itself. */
  const stopTimer = (): void => clearTimeout(timer);

  const decision = createDecision(options, {
    onStart: stopTimer,
    rememberFocus: () => follower.rememberFocus(),
    forgetFocus: () => follower.forgetFocus(),
  });
  const { status, isLocked } = decision;

  /* Questions ------------------------------------------------------------------------------------- */

  /** The questions of the app, given as a list or as a function. */
  const questions = (): readonly ApprovalQuestion[] => {
    const given = typeof options.questions === "function" ? options.questions() : options.questions;
    return given ?? NO_QUESTIONS;
  };
  /** Keeps an index inside the list of questions. */
  const inRange = (index: number): number => Math.max(0, Math.min(index, questions().length - 1));
  /** Index of the shown question, whatever the app passed. */
  const step = (): number => inRange(stepState.value());
  /** The question that is shown right now. */
  const question = (): ApprovalQuestion | undefined => questions()[step()];
  /** Tells whether Next submits instead of going on. */
  const isLastStep = (): boolean => step() >= questions().length - 1;
  /** Finds a question that can be answered now, or nothing while the answers are locked. */
  const openQuestion = (id: string): ApprovalQuestion | undefined =>
    isLocked() ? undefined : untrack(questions).find((item) => item.id === id);

  /** Shows another question, and takes the focus along. */
  function goTo(index: number): void {
    stopTimer();
    const target = untrack(() => inRange(index));
    if (isLocked() || target === untrack(step)) return;
    follower.rememberFocus();
    setControlledValue(stepState, target);
  }

  /** Goes on, or submits at the end, once the shown question is answered. */
  function next(): void {
    const shown = untrack(question);
    if (!shown || !untrack(() => isAnswered(shown.id))) return;
    if (untrack(isLastStep)) submit();
    else goTo(untrack(step) + 1);
  }

  /** Hands in all answers, or shows the first question that has none. */
  function submit(): void {
    const all = untrack(questions);
    const unanswered = all.findIndex((item) => !untrack(() => isAnswered(item.id)));
    if (unanswered !== -1) return goTo(unanswered);
    const answers = untrack(() => Object.fromEntries(all.map((item) => [item.id, answer(item.id)])));
    decision.make("submit", () => options.onSubmit?.(answers));
  }

  /* Answers --------------------------------------------------------------------------------------- */

  /** The answer to one question, empty when there is none yet. */
  const answer = (id: string): ApprovalAnswer => answersState.value()[id] ?? NO_ANSWER;
  /** Tells whether a question has an answer that counts. */
  const isAnswered = (id: string): boolean => isApprovalAnswered(answer(id));

  /** Stores an answer, which makes an old error worthless. */
  function setAnswer(id: string, given: ApprovalAnswer): void {
    stopTimer();
    decision.error.set(undefined);
    setControlledValue(answersState, (answers) => ({ ...answers, [id]: given }));
  }

  /** Picks options, and goes on by itself after a single choice. */
  function choose(id: string, values: readonly string[]): void {
    const target = openQuestion(id);
    if (!target) return;
    if (target.multiple) return setAnswer(id, { ...untrack(() => answer(id)), values: [...values] });
    setAnswer(id, { values: values.slice(0, 1) });
    if (target.autoAdvance !== false && values.length) advanceSoon(id);
  }

  /** Goes on shortly after a choice, unless another question is shown by then. */
  function advanceSoon(id: string): void {
    // Arrow keys pick on every press, so a choice made with the keyboard waits for Next. A label click counts as "virtual".
    if (untrack(isLastStep) || getInteractionModality() === "keyboard") return;
    timer = setTimeout(() => {
      if (untrack(question)?.id === id) next();
    }, options.autoAdvanceDelay ?? ADVANCE_DELAY);
  }

  /** Writes the own text, which replaces the picked option of a single choice. */
  function write(id: string, text: string): void {
    const target = openQuestion(id);
    if (!target) return;
    const keepsValues = target.multiple || !text.trim();
    setAnswer(id, { values: keepsValues ? untrack(() => answer(id)).values : [], custom: text });
  }

  /* Flow ------------------------------------------------------------------------------------------ */

  const follower = createFollower(options, { status, step, question, error: decision.error });
  if (getOwner())
    onCleanup(() => {
      stopTimer();
      decision.destroy();
    });

  const flow: Approval = {
    status,
    isSubmitting: () => status() === "submitting",
    isSettled: () => isApprovalSettled(status()),
    action: decision.action,
    actionDetail: decision.detail,
    error: decision.error,
    questions,
    step,
    question,
    isLastStep,
    answers: () => answersState.value(),
    answer,
    isAnswered,
    choose,
    write,
    goTo,
    back: () => goTo(untrack(step) - 1),
    next,
    submit,
    approve: (detail) => decision.make("approve", () => options.onApprove?.(detail), detail),
    reject: () => decision.make("reject", options.onReject),
    requestChanges: () => decision.make("request-changes", options.onRequestChanges),
    retry: decision.retry,
    undo: decision.undo,
    follow: follower.follow,
  };
  return flow;
}

/** Holds the answers and the step, or follows those of the app. */
const createStates = (options: ApprovalOptions) => ({
  answersState: controllable<ApprovalAnswers>(
    options.answers,
    options.defaultAnswers ?? {},
    options.onAnswersChange ?? ignore,
  ),
  stepState: controllable<number>(options.step, options.defaultStep ?? 0, options.onStepChange ?? ignore),
});
