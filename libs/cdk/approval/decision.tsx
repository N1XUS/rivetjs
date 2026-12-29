import { batch, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import { controllable, setControlledValue } from "../interactions/controllable.ts";
import { isApprovalSettled } from "./answers.ts";
import type { ApprovalAction, ApprovalOptions, ApprovalSettledStatus, ApprovalStatus } from "./types.ts";

/** The status each action leads to when the app has nothing against it. */
const RESULT: Record<ApprovalAction, ApprovalSettledStatus> = {
  approve: "approved",
  reject: "rejected",
  "request-changes": "changes-requested",
  submit: "answered",
};

/** What the rest of the flow does around a decision. */
interface DecisionHooks {
  /** Called at the start of every action, also of one that is ignored. */
  onStart: () => void;
  /** Called before the card changes, while the focus is still where it was. */
  rememberFocus: () => void;
  /** Called when an action failed, so the focus stays in its place. */
  forgetFocus: () => void;
}

/** The status of the card, and the actions that change it. */
export interface Decision {
  /** Where the card stands; `"submitting"` while a promise of the app is open. */
  status: () => ApprovalStatus;
  /** Tells whether there is an answer already, or one on its way. */
  isLocked: () => boolean;
  /** The action whose promise is open, `null` without one. */
  action: Signal<ApprovalAction | null>;
  /** What came with the last action, to tell one yes from another. */
  detail: Signal<unknown>;
  /** Why the last action failed, `undefined` when it did not. */
  error: Signal<unknown>;
  /** Runs the handler of the app, then settles the card. */
  make: (action: ApprovalAction, handler: (() => unknown) | undefined, detail?: unknown) => void;
  /** Runs the last action once more, after it failed. */
  retry: () => void;
  /** Takes the answer back, so that the card asks again. */
  undo: () => void;
  /** Ignores promises that are still open: there is nothing to settle. */
  destroy: () => void;
}

/** Holds the status and runs the actions, one at a time. */
export function createDecision(options: ApprovalOptions, hooks: DecisionHooks): Decision {
  // The handler is never missing: a settled card in a history must not warn that it is read-only.
  const decided = controllable<ApprovalStatus>(
    options.status,
    options.defaultStatus ?? "pending",
    options.onStatusChange ?? (() => {}),
  );
  const action = signal<ApprovalAction | null>(null);
  const detail = signal<unknown>(undefined);
  const error = signal<unknown>(undefined);
  /** Counts promises: only the last one may change the card. */
  let turn = 0;
  let again: (() => void) | undefined;
  /** Whether the app is still taking an answer back. */
  let isUndoing = false;

  /** The status of the app, or `"submitting"` while its promise is open. */
  const status = (): ApprovalStatus => {
    const value = decided.value();
    return value === "pending" && action() !== null ? "submitting" : value;
  };
  /** Tells whether there is an answer already, or one on its way. */
  const isLocked = (): boolean => untrack(status) !== "pending";
  /** Tells whether the status that is held says there is an answer. */
  const isDecided = (): boolean => isApprovalSettled(untrack(decided.value));

  /** Runs an action of the person, and remembers it for another try. */
  const make: Decision["make"] = (kind, handler, given) => {
    hooks.onStart();
    if (isLocked()) return;
    again = () => make(kind, handler, given);
    detail.set(given);
    error.set(undefined);
    hooks.rememberFocus();
    const work = untrack(() => handler?.());
    if (!isThenable(work)) return settle(kind);
    action.set(kind);
    waitFor(work, () => settle(kind), fail);
  };

  /** Waits for the app, and does nothing when something newer was started since. */
  const waitFor = (work: PromiseLike<unknown>, done: () => void, failed: (reason: unknown) => void): void => {
    const mine = ++turn;
    work.then(
      () => {
        if (mine === turn) done();
      },
      (reason: unknown) => {
        if (mine === turn) failed(reason);
      },
    );
  };

  /** Ends the flow with the result of an action. */
  const settle = (kind: ApprovalAction): void =>
    batch(() => {
      action.set(null);
      // The handler may have moved the app's own status already.
      if (!isDecided()) setControlledValue(decided, RESULT[kind]);
    });

  /** Goes back to asking, with the reason of the failure. */
  const fail = (reason: unknown): void => {
    hooks.forgetFocus();
    batch(() => {
      action.set(null);
      error.set(reason ?? new Error("The action failed."));
    });
  };

  /** Asks again, with the answers still there. */
  const reopen = (): void => {
    hooks.rememberFocus();
    batch(() => {
      error.set(undefined);
      if (isDecided()) setControlledValue(decided, "pending");
    });
  };

  const decision: Decision = {
    status,
    isLocked,
    action,
    detail,
    error,
    make,
    retry: () => again?.(),
    undo() {
      const settled = untrack(status);
      if (isUndoing || !isApprovalSettled(settled)) return;
      again = decision.undo;
      const work = untrack(() => options.onUndo?.(settled));
      if (!isThenable(work)) return reopen();
      isUndoing = true;
      waitFor(
        work,
        () => {
          isUndoing = false;
          reopen();
        },
        (reason) => {
          isUndoing = false;
          error.set(reason ?? new Error("The answer could not be taken back."));
        },
      );
    },
    destroy: () => void turn++,
  };
  return decision;
}

/** Tells whether a handler of the app returned something to wait for. */
const isThenable = (work: unknown): work is PromiseLike<unknown> =>
  typeof (work as PromiseLike<unknown> | undefined)?.then === "function";
