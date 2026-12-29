import { moveFocus, reducesMotion, tick } from "../gestures/index.tsx";
import { amountText } from "../money/index.tsx";
import type { AmountText } from "../money/index.tsx";
import { createDoneButton } from "./done-button.ts";
import { createFlight } from "./flight.ts";
import { createKeypad } from "./keypad.ts";
import { createNumber } from "./number.ts";
import { createParts } from "./parts.ts";
import { createResult } from "./result.ts";
import type { BalanceChange } from "./result.ts";
import { listenToRoot } from "./root-events.ts";
import { writeChecks, writeState } from "./state.ts";
import { createTypedAmount } from "./typed-amount.ts";
import type { AmountInputController, AmountInputOptions, AmountInputState } from "./types.ts";
import { createWidthWatch } from "./width-watch.ts";

/** A quick answer must not flash. */
const SHORTEST_WAIT = 600;
/** The mark is almost down when it opens to the button. */
const OPEN_DELAY = 190;

const controllers = new WeakMap<HTMLElement, AmountInputController>();

/** An amount that goes `idle → sending → sent`. Its parts are listed in CLAUDE.md. */
export function attachAmountInput(root: HTMLElement, options: AmountInputOptions): AmountInputController {
  const existing = controllers.get(root);
  if (existing) return existing;

  const document = root.ownerDocument;
  const parts = createParts(root);
  const amount = createTypedAmount(options);
  const number = createNumber(parts, amount, options);
  const flight = createFlight(root, parts);
  const result = createResult(parts, options);
  const doneButton = createDoneButton(root, parts, options, { isSent: () => state === "sent", close });
  const keypad = createKeypad(document.defaultView!, parts, { type, hasText: () => !!amount.text });
  const width = createWidthWatch(parts.value, () => {
    number.refit(false);
    if (state !== "idle") flight.replace(state === "sent");
  });

  let state: AmountInputState = "idle";
  let isDestroyed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** Tells whether somebody can type and send right now. */
  const canChange = (): boolean => state === "idle" && !options.isDisabled;
  /** Gives a tick in the hand, unless the app wants none. */
  const buzz = (duration: number): void => {
    if (!options.isSilent) tick(duration);
  };

  /** Goes to another state, writes the page and tells the app. */
  function setState(next: AmountInputState, error?: unknown): void {
    state = next;
    writeState(root, parts, next);
    options.onStateChange?.(next, error);
  }

  /** Shows the amount and whether it can be sent. */
  function draw(isAnimated: boolean): void {
    width.observe(parts.value);
    number.draw(isAnimated);
    writeChecks(root, parts, amount, state === "idle");
  }

  /* Typing ---------------------------------------------------------------------------------------- */

  /** Types one key, or several digits together. */
  function type(key: string): void {
    if (!canChange()) return;
    keypad.flash(key);
    change(amount.withKey(key));
  }

  /** Takes a new text and reports it, or refuses when nothing would change. */
  function change(text: AmountText | null): void {
    if (text === null || text === amount.text) return refuse();
    amount.text = text;
    root.removeAttribute("data-failed");
    buzz(6);
    draw(true);
    options.onChange?.(amount.value, text);
  }

  /** Makes a refusal felt and seen: a tick and a shake. */
  function refuse(): void {
    buzz(20);
    number.shake();
  }

  /* Sending --------------------------------------------------------------------------------------- */

  /** Hands the amount to the app and waits for its answer. */
  function send(): void {
    const { balance: before, onSend } = options;
    if (state !== "idle" || !amount.canBeSent || !onSend) return;
    const sent = amount.value;
    root.removeAttribute("data-failed");
    clearTimeout(timer);
    setState("sending");
    buzz(12);
    flight.closeToCircle();

    const startedAt = performance.now();
    /** Uses the answer after the shortest wait, unless the component is gone. */
    const settle = (then: () => void): void => {
      if (isDestroyed) return;
      timer = setTimeout(then, Math.max(0, SHORTEST_WAIT - (performance.now() - startedAt)));
    };
    // Called right here, not in a promise: a payment sheet needs the press that is still going on.
    try {
      Promise.resolve(onSend.call(options, sent)).then(
        () => settle(() => succeed(sent, before)),
        (error: unknown) => settle(() => fail(error)),
      );
    } catch (error) {
      settle(() => fail(error));
    }
  }

  /** Shows the mark with the sent amount and the new balance. */
  function succeed(sent: number, before: number | undefined): void {
    const hadFocus = !!parts.sendButton?.contains(document.activeElement);
    const balance: BalanceChange = { before, after: balanceAfter(sent, before) };
    result.prepare(balance);
    doneButton.show();
    flight.measure();
    setState("sent");
    buzz(20);
    flight.showMark();
    result.appear(balance);
    doneButton.appear();
    if (hadFocus) moveFocus(parts.doneButton);
    doneButton.startFilling();
  }

  /** What is left after sending. The app may have booked the amount already. */
  function balanceAfter(sent: number, before: number | undefined): number | undefined {
    const { balance } = options;
    if (balance !== before) return balance;
    return before === undefined ? undefined : before - sent;
  }

  /** Gives the button back and keeps the amount for another try. */
  function fail(error: unknown): void {
    root.setAttribute("data-failed", "");
    setState("idle", error);
    writeChecks(root, parts, amount, true);
    flight.openToButton(finishClosing);
    refuse();
  }

  /** Closes the result and starts again with an empty amount. */
  function close(): void {
    if (state !== "sent") return;
    const { doneButton: done } = parts;
    const hadFocus = !!done && document.activeElement === done;
    doneButton.leave();
    amount.text = "";
    root.setAttribute("data-closing", "");
    setState("idle");
    flight.hideMark();
    clearTimeout(timer);
    timer = setTimeout(() => flight.openToButton(finishClosing), reducesMotion() ? 0 : OPEN_DELAY);
    draw(true);
    options.onChange?.(0, amount.text);
    if (hadFocus) moveFocus(parts.field);
  }

  /** Hands the parts back to CSS once the button is whole again. */
  function finishClosing(): void {
    if (state !== "idle") return;
    root.removeAttribute("data-closing");
    flight.clearStyles();
  }

  /* Controller ------------------------------------------------------------------------------------ */

  const controller: AmountInputController = {
    get amount() {
      return amount.value;
    },
    get text() {
      return amount.text;
    },
    get state() {
      return state;
    },
    press: keypad.press,
    input() {
      if (!canChange()) return draw(false);
      const text = amount.read(parts.field?.value ?? "", options.locale);
      // The field may show more than was taken from it.
      if (text === amount.text) draw(true);
      change(text);
    },
    type,
    take(next) {
      if (next !== amount.value && canChange()) change(amountText(next, options.currency));
    },
    show(next) {
      if (next === amount.value || state !== "idle") return;
      amount.text = amountText(next, options.currency);
      draw(true);
    },
    refresh() {
      amount.text = amount.read(amount.text, "en-US");
      if (state === "idle") draw(false);
    },
    send,
    close,
    destroy() {
      isDestroyed = true;
      clearTimeout(timer);
      stopListening();
      width.destroy();
      for (const part of [keypad, doneButton, number, flight, result]) part.destroy();
      controllers.delete(root);
    },
  };

  amount.text = amount.read(parts.field?.value ?? "", options.locale);
  // The server made a long number fit by its length; from here on it is measured.
  root.style.setProperty("--amount-input-length", "0");
  number.refit(false);
  writeChecks(root, parts, amount, true);
  width.observe(parts.value);
  const stopListening = listenToRoot(root, parts, {
    press: keypad.press,
    close,
    isIdle: () => state === "idle",
  });
  controllers.set(root, controller);
  return controller;
}
