import { moveFocus, tick, usesPointer, watchInput } from "../gestures/index.tsx";
import { createAmounts } from "./amounts.ts";
import { createDiscountRow, discountText } from "./discount-row.ts";
import { readFirstAnswer } from "./first-answer.ts";
import type { ShownAnswer } from "./first-answer.ts";
import { createParts } from "./parts.ts";
import { createPill } from "./pill.ts";
import { createPillEvents } from "./pill-events.ts";
import { writeState } from "./pill-state.ts";
import type { PromoAnswer, PromoCodeController, PromoCodeOptions, PromoReply, PromoState } from "./types.ts";
import { createWords } from "./words.ts";

/** A quick answer must not flash. */
const SHORTEST_CHECK = 350;
/** The letters fade out before the field is emptied. */
const FADE_OUT = 180;

/** One try to get a code accepted. */
interface Question {
  /** The code the app is asked about. */
  code: string;
  /** Whether somebody typed it, which decides if the keyboard comes back. */
  isTyped: boolean;
  /** The code that was accepted before; it stays when no answer comes. */
  previous: ShownAnswer | null;
}

const controllers = new WeakMap<HTMLElement, PromoCodeController>();

/** Makes a code of typed text: capitals, without spaces. */
export const normalizeCode = (text: string): string => text.replace(/\s+/g, "").toUpperCase();

/** One pill that goes `idle → editing → checking → accepted`. Its parts are listed in CLAUDE.md. */
export function attachPromoCode(root: HTMLElement, options: PromoCodeOptions): PromoCodeController {
  const existing = controllers.get(root);
  if (existing) return existing;

  const document = root.ownerDocument;
  const parts = createParts(root);
  const pill = createPill(root, parts);
  const words = createWords(root, parts, options);
  const amounts = createAmounts(options, () => state === "checking");
  const discountRow = createDiscountRow(parts, amounts, options);

  let state = (root.dataset.state as PromoState | undefined) ?? "idle";
  let shown = readFirstAnswer(root, parts, options);
  /** Counts questions: only the answer to the last one is used. */
  let turn = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** Uses the way of the app to make a code, or ours. */
  const normalize = (text: string): string => (options.normalize ?? normalizeCode)(text);
  /** Tells whether the focus is anywhere inside the promo code. */
  const hasFocus = (): boolean => root.contains(document.activeElement);

  /* States ---------------------------------------------------------------------------------------- */

  /** Goes to another state: moves the pill, writes the page and tells the app. */
  function setState(next: PromoState): void {
    if (state === next) return;
    state = next;
    pill.moveTo(next, () => writeState(root, parts, next, shown.code));
    options.onStateChange?.(next);
  }

  /** Opens the closed pill, so that a code can be typed. */
  function open(): void {
    if (state !== "idle" || options.isDisabled) return;
    clearTimeout(timer);
    setState("editing");
  }

  /** Closes the pill and forgets the code and its answer. */
  function close(): void {
    turn++;
    clearTimeout(timer);
    setState("idle");
    words.clearNote();
    forgetAnswer();
    timer = setTimeout(() => {
      const { acceptedCode, input } = parts;
      if (input) input.value = "";
      if (acceptedCode) acceptedCode.textContent = "";
    }, FADE_OUT);
  }

  /** Drops an answer that no longer fits and tells the app. */
  function forgetAnswer(): void {
    if (!shown.answer) return;
    shown = { code: "", answer: null };
    options.onAnswer?.("", null);
  }

  /* Asking ---------------------------------------------------------------------------------------- */

  /** Starts a try with the given code, or with what is in the field. */
  function apply(given?: string): void {
    const isTyped = given === undefined;
    if (options.isDisabled || state === "checking" || (isTyped && state !== "editing")) return;
    const code = normalize(given ?? parts.input?.value ?? "");
    if (!code) {
      if (isTyped) moveFocus(parts.input);
      return;
    }
    const previous = state === "accepted" ? shown : null;
    if (previous?.code !== code) ask({ code, isTyped, previous });
  }

  /** Asks the app about a code and shows that it is being checked. */
  function ask(question: Question): void {
    clearTimeout(timer);
    if (parts.input) parts.input.value = question.code;
    const mine = ++turn;
    const startedAt = performance.now();

    let reply: PromoReply | Promise<PromoReply>;
    try {
      reply = options.onApply(question.code);
    } catch (error) {
      return giveUp(question, error);
    }

    setState("checking");
    words.clearNote();
    words.announce(options.checkingText);
    if (!(reply instanceof Promise)) return receive(question, reply);

    /** Uses the reply after the shortest wait, and only when nobody asked again. */
    const settle = (then: () => void): void => {
      if (mine !== turn) return;
      timer = setTimeout(then, Math.max(0, SHORTEST_CHECK - (performance.now() - startedAt)));
    };
    reply.then(
      (answer) => settle(() => receive(question, answer)),
      (error: unknown) => settle(() => giveUp(question, error)),
    );
  }

  /** Shows the reply of the app and hands the focus back after a refusal. */
  function receive(question: Question, reply: PromoReply): void {
    const answer = reply ?? options.answer;
    if (!answer) return giveUp(question, new Error("onApply gave no answer"));
    showAnswer(question.code, answer);
    if (answer.status !== "accepted") {
      signalRefusal();
      // No keyboard comes up for a code that nobody typed.
      if (question.isTyped && (hasFocus() || document.activeElement === document.body))
        moveFocus(parts.input);
    }
    options.onAnswer?.(question.code, answer);
  }

  /** Ends a try without an answer: the code stays, or the one accepted before. */
  function giveUp({ previous }: Question, error: unknown): void {
    if (previous?.answer) showAnswer(previous.code, previous.answer);
    else {
      setState("editing");
      signalRefusal();
      amounts.queueFlush();
    }
    showFailure(options.failedText(error));
  }

  /** Takes the accepted code away, and brings it back when the app fails. */
  function remove(): void {
    if (state !== "accepted" || options.isDisabled) return;
    const removed = shown;
    const hadFocus = hasFocus();
    discountRow.hide();
    close();
    words.announce(options.removedText);
    amounts.queueFlush();
    if (hadFocus && !usesPointer(document)) events.withoutOpening(() => moveFocus(parts.input));

    /** Shows the removed code again, unless somebody has opened the pill since. */
    const bringBack = (error: unknown): void => {
      const hasMovedOn = state !== "idle";
      if (hasMovedOn || !removed.answer) return;
      showAnswer(removed.code, removed.answer);
      options.onAnswer?.(removed.code, removed.answer);
      showFailure(options.removeFailedText(error));
    };
    try {
      const reply = options.onRemove?.(removed.code);
      if (reply instanceof Promise) reply.catch(bringBack);
    } catch (error) {
      bringBack(error);
    }
  }

  /* Showing --------------------------------------------------------------------------------------- */

  /** Puts an answer on the page: state, words, discount and amounts. */
  function showAnswer(code: string, answer: PromoAnswer): void {
    clearTimeout(timer);
    shown = { code, answer };
    if (parts.input && parts.input.value !== code) parts.input.value = code;

    if (answer.status === "accepted") {
      const isNew = state !== "accepted";
      setState("accepted");
      words.clearNote();
      words.announce(options.acceptedText(code, discountText(answer, options)));
      discountRow.show(code, answer);
      if (isNew && !options.isSilent) tick(12);
    } else {
      const wasOnRemove = !!parts.removeButton?.contains(document.activeElement) && !usesPointer(document);
      setState("editing");
      if (wasOnRemove) moveFocus(parts.input);
      discountRow.hide();
      words.setNote(answer.status, answer.reason);
      words.announce(answer.reason);
    }
    amounts.queueFlush();
  }

  /** Says under the field that something went wrong. */
  function showFailure(text: string): void {
    words.setNote("failed", text);
    words.announce(text);
  }

  /** Makes a refusal felt and seen: a tick and a shake. */
  function signalRefusal(): void {
    if (!options.isSilent) tick(20);
    words.shake();
  }

  /* Controller ------------------------------------------------------------------------------------ */

  const events = createPillEvents(root, parts, {
    normalize,
    isEditing: () => state === "editing",
    open,
    close,
    apply,
    remove,
    onEdit() {
      if (!root.dataset.note) return;
      words.clearNote();
      forgetAnswer();
    },
  });

  const controller: PromoCodeController = {
    get state() {
      return state;
    },
    handle: events.handle,
    open() {
      if (options.isDisabled) return;
      open();
      moveFocus(parts.input);
    },
    apply,
    remove,
    show(code, answer) {
      const isShown = code === shown.code && JSON.stringify(answer) === JSON.stringify(shown.answer);
      if (state === "checking" || isShown) return;
      turn++;
      if (answer) return showAnswer(code, answer);
      shown = { code: "", answer: null };
      discountRow.hide();
      if (state === "accepted") {
        close();
        amounts.queueFlush();
      } else words.clearNote();
    },
    line: amounts.add,
    destroy() {
      turn++;
      clearTimeout(timer);
      events.destroy();
      pill.destroy();
      discountRow.destroy();
      amounts.destroy();
      controllers.delete(root);
    },
  };

  watchInput(document);
  pill.reserveEnd(state);
  if (options.isListening !== false) events.listen();
  controllers.set(root, controller);
  return controller;
}
