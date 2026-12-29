import { controllable, controlledValue, setControlledValue } from "@rivetjs/cdk/interactions";
import { attachMorphButton } from "@rivetjs/cdk/morph-button";
import type { MorphButtonController, MorphButtonStatus } from "@rivetjs/cdk/morph-button";
import { signal, untrack } from "@rivetjs/reactivity";

import { accessorIfLive } from "../../utils/live.tsx";
import type { MorphButtonState } from "./context.ts";
import { createControllerOptions } from "./controller-options.ts";
import { amountText, wordOf } from "./labels.ts";
import { readLook } from "./look.ts";
import type { MorphButtonRootProps } from "./root.tsx";
import { createWork, isPromise } from "./work.ts";

/** The tick can be looked at this long before the card opens, in ms. */
const UNTIL_CARD = 950;
/** The same, before the button comes back. */
const UNTIL_BUTTON = 1700;

/** The status of a button with its presses, its failure and its motion, see `createButtonState`. */
export type ButtonState = ReturnType<typeof createButtonState>;

/** Holds what the button shows, waits for the promise of a press, and tells the motion of `@rivetjs/cdk/morph-button`. */
export function createButtonState(props: MorphButtonRootProps, root: () => HTMLElement | null | undefined) {
  const given = accessorIfLive(props, "status") as MorphButtonRootProps["status"];
  const state = controllable<MorphButtonStatus>(
    given,
    props.defaultStatus ?? "idle",
    (next: MorphButtonStatus) => props.onStatusChange?.(next),
  );
  const look = readLook(props, untrack(state.value));
  let morph: MorphButtonController | undefined;
  /** What the promise was rejected with. */
  let reason: unknown;
  /** Whether a press was taken: its click sends the form. */
  let isTaken = false;
  /** Whether the app asks for a press: that counts in the card and after the tick too. */
  let isAsked = false;

  /** The text of the app for the last failure. */
  const readError = (): string => {
    const { error } = props;
    return (typeof error === "function" ? error(reason) : error) ?? "";
  };
  // It stays after the failure is over: the text is still leaving then.
  const failure = signal(look.first === "failed" ? untrack(readError) : "");
  const hasFailed = signal(look.first === "failed");

  /** Moves the status, ours or the one of the app. */
  const change = (next: MorphButtonStatus): void => {
    if (next === "idle") work.drop();
    setControlledValue(state, next);
  };
  const work = createWork(change);

  /** Closes the card for the motion. `false`: the app keeps it open. */
  const closeCard = (): boolean => {
    change("idle");
    return untrack(() => controlledValue(state)) === "idle";
  };

  /** Starts the motion on the first need, nothing before the button is in the page. */
  const attach = (): MorphButtonController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      morph ??= attachMorphButton(element, createControllerOptions(props, closeCard));
      return morph;
    });

  /** Plays the way to a status, and after the tick goes on to the card or back to the button. */
  const show = (status: MorphButtonStatus): void => {
    const untilSeen = attach()?.go(status) ?? 0;
    if (status !== "done") return;
    const hasCard = untrack(() => props.card) !== undefined;
    work.goOn(hasCard ? "card" : "idle", untilSeen + (hasCard ? UNTIL_CARD : UNTIL_BUTTON));
  };

  /** Presses the real button, so that a form is sent as well. */
  const pressAgain = (): void => {
    isAsked = true;
    root()?.querySelector<HTMLElement>(":scope > [data-morph-press]")?.click();
    isAsked = false;
  };

  /** Tells whether the button works or has just finished: then it takes no press. */
  const isWaiting = (): boolean => state.value() === "pending" || state.value() === "done";

  const shared: MorphButtonState = {
    status: state.value,
    progress: () => props.progress,
    error: failure,
    press: pressAgain,
    close: () => change("idle"),
  };

  return {
    look,
    shared,
    hasFailed,
    isWaiting,
    attach,

    /** Takes a press of the button, unless it waits or is disabled. */
    press(): void {
      const status = untrack(() => controlledValue(state));
      isTaken = status === "idle" || status === "failed" || (isAsked && status !== "pending");
      if (!isTaken || untrack(() => props.isDisabled)) return;
      const answer = props.onPress?.();
      if (!isPromise(answer)) return;
      work.follow(answer, (error) => {
        reason = error;
      });
    },

    /** Takes the click of the button, which would send the form once more while it waits. */
    click(event: MouseEvent): void {
      props.buttonProps?.onClick?.(event);
      if (!isTaken && untrack(isWaiting)) event.preventDefault();
      isTaken = false;
    },

    /** Goes along with status, progress and words, also when the app changes them. Runs again whenever one of them does. */
    follow(): void {
      const status = state.value();
      const { progress } = props;
      // Read only to be followed: a label may change while it is shown.
      wordOf(props.labels, status);
      if (progress !== undefined) amountText(progress, props.formatProgress);
      const text = status === "failed" ? readError() : undefined;
      untrack(() => {
        if (text !== undefined) {
          failure.set(text);
          hasFailed.set(true);
        }
        const motion = attach();
        if (look.isBar) motion?.progress(progress);
        // Once the texts are in the page.
        queueMicrotask(() => {
          if (untrack(state.value) === status) show(status);
        });
      });
    },

    /** Ends timers and motion, and ignores an answer that is still on its way. */
    destroy(): void {
      work.drop();
      morph?.destroy();
    },
  };
}
