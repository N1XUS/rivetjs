import { attachHold, clamp, reducesMotion, tick } from "../gestures/index.tsx";
import { createFill } from "./fill.ts";
import type { HoldButtonController, HoldButtonOptions, HoldButtonState } from "./types.ts";

/** How long to hold when the host says nothing, in milliseconds. */
const DURATION = 1100;
/** How long the answer stays when the host says nothing, in milliseconds. */
const RESET_AFTER = 1600;
/** How long the hint stays, in milliseconds. */
const HINT = 2000;
/** The finger may leave the button by this many pixels. */
const MARGIN = 24;
/** Let go before this share of the time: it was a press, not a change of mind. */
const SHORT = 0.35;

const controllers = new WeakMap<HTMLElement, HoldButtonController>();

/** Makes a button act only after it was held for a while. Letting go before that takes everything back. */
export function attachHoldButton(button: HTMLElement, options: HoldButtonOptions = {}): HoldButtonController {
  const existing = controllers.get(button);
  if (existing) return existing;
  const fill = createFill(button);
  let state: HoldButtonState = "idle";
  /** One clock for all: the end of the hold, of the hint and of the answer. */
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Counts the questions: an answer that comes after a reset or the end belongs to nobody. */
  let turn = 0;
  /** The button in the window, measured at the press. */
  let box: DOMRect | undefined;
  /** The key that holds the button now. */
  let heldKey: string | undefined;

  /** Writes a state, and tells the host about it. */
  const setState = (next: HoldButtonState, error?: unknown): void => {
    if (next === state && error === undefined) return;
    state = next;
    if (next === "idle") button.removeAttribute("data-state");
    else button.setAttribute("data-state", next);
    options.onStateChange?.(next, error);
  };
  /** Stops clock and fill where they are, and returns how much is filled. */
  const stop = (): number => {
    clearTimeout(timer);
    return fill.stop();
  };

  /** Starts to hold, from where the fill is. `since`: when the press happened, which may be a while ago. */
  const begin = (since: number): void => {
    if (state === "busy" || state === "done") return;
    const from = stop();
    const duration = Math.max(1, options.duration ?? DURATION);
    const rested = clamp(performance.now() - since, 0, duration);
    const start = performance.now() - from * duration - rested;
    fill.prepare();
    setState("holding");
    timer = setTimeout(finish, fill.run(start, duration));
  };
  /** Lets go before the time is over. A short press gets the hint, a change of mind gets nothing. */
  const release = (isCancelled = false): void => {
    if (state !== "holding") return;
    const value = stop();
    fill.goBack();
    if (isCancelled || value > SHORT) setState("idle");
    else hint();
  };
  /** Says for a moment what to do. */
  const hint = (): void => {
    setState("hint");
    clearTimeout(timer);
    timer = setTimeout(() => state === "hint" && setState("idle"), HINT);
  };
  /** Goes back to how it was, from every state. */
  const reset = (): void => {
    if (state === "idle") return;
    stop();
    fill.goBack();
    setState("idle");
  };

  /** Held long enough: acts, and waits for the answer. */
  const finish = (): void => {
    // Disabled while it was held.
    if (options.isDisabled) return release(true);
    stop();
    fill.complete();
    if (!options.isSilent) tick(24);
    let answer: unknown;
    try {
      answer = options.onHold?.();
    } catch (error) {
      return fail(error);
    }
    if (isPromise(answer)) waitFor(answer);
    else succeed();
  };
  /** Stays filled until the promise settles, unless something else happens before. */
  const waitFor = (answer: PromiseLike<unknown>): void => {
    setState("busy");
    const mine = ++turn;
    /** Whether this is still the answer the button waits for. */
    const isAwaited = (): boolean => mine === turn && state === "busy";
    answer.then(
      () => isAwaited() && succeed(),
      (error: unknown) => isAwaited() && fail(error),
    );
  };
  /** Shows that it happened, and goes back after a while. */
  const succeed = (): void => {
    setState("done");
    button.removeAttribute("data-active");
    const after = options.resetAfter ?? RESET_AFTER;
    if (Number.isFinite(after)) timer = setTimeout(reset, after);
  };
  /** Goes back with a shake, and tells the host why. */
  const fail = (error: unknown): void => {
    fill.goBack();
    setState("idle", error ?? new Error("The action failed"));
    if (!reducesMotion()) shake(button);
  };

  /** Ends the hold when the finger is well outside of the button. */
  const checkInside = ({ clientX: x, clientY: y }: PointerEvent): void => {
    if (!box) return;
    const isBeside = x < box.left - MARGIN || x > box.right + MARGIN;
    const isAboveOrBelow = y < box.top - MARGIN || y > box.bottom + MARGIN;
    if (isBeside || isAboveOrBelow) release(true);
  };
  const hold = attachHold(button, {
    // The gesture only tracks the finger; the time is counted here, because it goes on from where the fill is.
    delay: 0,
    slack: Infinity,
    canStart: () => !options.isDisabled && state !== "busy" && state !== "done",
    onPress(event) {
      box = button.getBoundingClientRect();
      begin(event.timeStamp || performance.now());
    },
    onHold() {},
    onMove: checkInside,
    onEnd: (_, end) => release(end.isCancelled),
    onAbandon: () => release(),
  });
  /** The focus is gone, and the `keyup` goes with it. */
  const blur = (): void => {
    heldKey = undefined;
    release(true);
  };
  button.addEventListener("blur", blur);

  const self: HoldButtonController = {
    get state() {
      return state;
    },
    press: hold.press,
    cancel: hold.cancel,
    key(event) {
      if (event.key !== " " && event.key !== "Enter") return;
      // A button would be clicked by them.
      event.preventDefault();
      if (event.type === "keyup") {
        if (heldKey === event.key) release();
        heldKey = undefined;
        return;
      }
      if (event.repeat || heldKey || options.isDisabled) return;
      heldKey = event.key;
      begin(performance.now());
    },
    click(event) {
      if (event.detail === 0 && state === "idle" && !options.isDisabled) hint();
    },
    reset,
    destroy() {
      turn++;
      hold.destroy();
      button.removeEventListener("blur", blur);
      stop();
      fill.destroy();
      controllers.delete(button);
    },
  };
  controllers.set(button, self);
  return self;
}

/** Whether an answer comes later. */
const isPromise = (answer: unknown): answer is PromiseLike<unknown> =>
  typeof (answer as PromiseLike<unknown> | undefined)?.then === "function";

/** A short shake from side to side: that did not work. */
const shake = (button: HTMLElement): void => {
  const frames = [0, -6, 4, -2, 0].map((shift) => ({ translate: `${shift}px` }));
  button.animate?.(frames, { duration: 320, easing: "ease-out" });
};
