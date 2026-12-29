import { untrack } from "@rivetjs/reactivity";

import { moveFocus } from "../gestures/focus.ts";
import { isApprovalSettled } from "./answers.ts";
import type { Approval, ApprovalOptions, ApprovalStatus } from "./types.ts";

/** What of the flow is followed: a change here moves the focus or is spoken. */
type Followed = Pick<Approval, "status" | "step" | "question" | "error">;

/** The flow as it was when the page followed it last. */
interface Shown {
  /** Index of the question that was shown. */
  step: number;
  /** Where the card stood at that time. */
  status: ApprovalStatus;
  /** The failure that was spoken already. */
  error: unknown;
}

/** Keeps the focus inside a card that changes, and speaks what changed. */
export interface Follower {
  /** Compares the flow with the last time and acts on what is new. Run it in a client effect. */
  follow: (root: HTMLElement | undefined) => void;
  /** Notes whether the focus is in the card before something in it folds away. */
  rememberFocus: () => void;
  /** Leaves the focus alone, because nothing folded away after all. */
  forgetFocus: () => void;
}

/** Creates the follower of one flow, which starts from how the flow stands now. */
export function createFollower(options: ApprovalOptions, flow: Followed): Follower {
  let root: HTMLElement | undefined;
  let hadFocus = false;
  let shown: Shown = { step: untrack(flow.step), status: untrack(flow.status), error: undefined };

  /** Tells whether the focus is anywhere inside the card. */
  const hasFocus = (): boolean => !!root && root.contains(document.activeElement);

  /** Speaks a new failure or a new answer, each of them once. */
  const announce = (before: Shown, now: Shown): void => {
    const { announceError, announceStatus } = options;
    if (now.error !== undefined && now.error !== before.error && announceError)
      speak(announceError(now.error), "assertive");
    if (isApprovalSettled(now.status) && now.status !== before.status && announceStatus)
      speak(announceStatus(now.status), "polite");
  };

  const follower: Follower = {
    follow(element) {
      root = element;
      const before = shown;
      const now: Shown = { step: flow.step(), status: flow.status(), error: flow.error() };
      shown = now;
      announce(before, now);

      const isSettled = isApprovalSettled(now.status);
      const hasMoved = now.step !== before.step || isSettled !== isApprovalSettled(before.status);
      if (!hasMoved || !element || !(hadFocus || hasFocus())) return;
      hadFocus = false;
      const questionId = isSettled ? undefined : untrack(flow.question)?.id;
      // After this flush: the new question has lost `inert` by then.
      queueMicrotask(() => focusQuestion(element, questionId));
    },
    rememberFocus: () => void (hadFocus = hasFocus()),
    forgetFocus: () => void (hadFocus = false),
  };
  return follower;
}

/** Moves the focus to the title of a question, or to the card itself without one. */
function focusQuestion(root: HTMLElement, id: string | undefined): void {
  const active = document.activeElement;
  const isElsewhere = !!active && active !== document.body && !root.contains(active);
  if (isElsewhere) return;
  const questions = [...root.querySelectorAll<HTMLElement>("[data-approval-question]")];
  const question =
    id === undefined ? undefined : questions.find((item) => item.dataset.approvalQuestion === id);
  moveFocus(question?.querySelector<HTMLElement>("[data-approval-focus]") ?? question ?? root);
}

/** Speaks to screen readers. The announcer is loaded with the first message. */
const speak = (message: string, assertiveness: "polite" | "assertive"): void =>
  void import("./speak.ts").then((module) => module.speak(message, assertiveness));
