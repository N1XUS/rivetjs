// A promo code in one pill: closed, typed, checked, accepted or refused. Reads its parts by attribute, so any markup works:
//   [data-promo-code]                       gets data-state="idle | editing | checking | accepted", data-note="refused | waiting | failed",
//                                           data-active while the width changes
//     [data-promo-pill]                     as wide as the state needs at rest; put the size of each state into CSS
//       [data-promo-skin]                   its surface, cut while the width changes
//       input[data-promo-input]             the field; `hidden` while a code is accepted, a form gets its value all the same
//       [data-promo-text]                   the accepted code as plain text, exactly where the letters of the field stand; the pill is as
//                                           wide as it
//       [data-promo-end]                    what stands at the end of the pill and travels with it
//         [data-promo-apply], [data-promo-remove]
//     [data-promo-note]                     the reason, text only
//     [data-promo-status]                   role="status"
//     [data-promo-discount]                 optional: a row that is there while a code is accepted
//       [data-promo-name], [data-promo-off] its words and its amount
// It asks nobody by itself: `onApply` does, and says what came out of it.
import {
  animateAfter,
  clamp,
  directionOf,
  glide,
  moveFocus,
  reducesMotion,
  samplesDuration,
  springCurve,
  springValue,
  tick,
  usesPointer,
  watchInput,
} from "../gestures/index.tsx";
import { rollNumber, stopNumberRoll, stopTextSwap, swapText } from "../text-transition/index.tsx";

export type PromoAnswer =
  /** `amount`: what it takes off, in the smallest unit. `label`: words for the row, by default the code. */
  | { status: "accepted"; amount?: number; label?: string }
  /** It will not work: `reason` says why. */
  | { status: "refused"; reason: string }
  /** It works as soon as something else is there: `reason` says what is missing. */
  | { status: "waiting"; reason: string };

export type PromoState = "idle" | "editing" | "checking" | "accepted";

export interface PromoCodeOptions {
  /** What the app says about a code now, for a promise that brings no answer of its own. */
  answer?: PromoAnswer | null;
  /** Is asked once for each try. A rejected promise is no answer: the code stays and can be tried again. */
  onApply: (code: string) => PromoAnswer | null | undefined | void | Promise<PromoAnswer | null | undefined | void>;
  /** The code was taken away. When it returns a promise that is rejected, the code comes back. */
  onRemove?: (code: string) => unknown;
  /** What is known about the code in the field changed here: an answer came, or typing made the last one worthless (`null`). */
  onAnswer?: (code: string, answer: PromoAnswer | null) => void;
  onStateChange?: (state: PromoState) => void;
  /** Makes a code of what is typed or pasted. @default capitals, without spaces */
  normalize?: (text: string) => string;
  /** The amount of the discount row. */
  formatAmount?: (amount: number) => string;
  /** Decimal separator of the amounts. @default "." */
  decimal?: string;
  /** No ticks in the hand. */
  isSilent?: boolean;
  checkingText: string;
  /** For a screen reader; `amount` is formatted, and empty without one. */
  acceptedText: (code: string, amount: string) => string;
  removedText: string;
  /** Under the field when no answer came. */
  failedText: (error: unknown) => string;
  /** The same when it could not be taken away. */
  removeFailedText: (error: unknown) => string;
}

export interface PromoCodeController {
  readonly state: PromoState;
  /** An event of the page that came before this was attached: `focusin`, `focusout`, `input`, `keydown`, `click`. */
  handle(event: Event): void;
  open(): void;
  /** Asks about the code in the field. Does nothing while it is being asked already. */
  apply(): void;
  remove(): void;
  /** The app says something about a code by itself: a code that waited works now. Nothing is reported back. */
  show(code: string, answer: PromoAnswer | null): void;
  /**
   * An amount that depends on the code changed. All amounts of one moment change one after the other, from top to bottom, and not
   * before the answer is on the page.
   */
  line(element: HTMLElement, text: string, value: number): void;
  destroy(): void;
}

/** How long it waits at least, so that a quick answer does not flash. */
const SHORTEST_WAIT = 350;
/** After the answer: the row, its amount. */
const ROW = 80;
const AMOUNTS = 145;
/** From one amount to the next, and from one digit to the next. */
const NEXT_AMOUNT = 65;
const NEXT_DIGIT = 26;

const FAST = "cubic-bezier(0.2, 0, 0, 1)";

export const normalizeCode = (text: string): string => text.replace(/\s+/g, "").toUpperCase();

const controllers = new WeakMap<HTMLElement, PromoCodeController>();

/** Two browsers, or one and the server, may put other spaces into the same time or amount: that is no news. */
const isSame = (one: string | null | undefined, other: string | null | undefined): boolean =>
  (one ?? "").replace(/\s/g, "") === (other ?? "").replace(/\s/g, "");

export function attachPromoCode(root: HTMLElement, options: PromoCodeOptions): PromoCodeController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const document = root.ownerDocument;
  const part = <T extends HTMLElement = HTMLElement>(name: string): T | null => root.querySelector<T>(`[data-promo-${name}]`);
  const pill = part("pill")!;
  const skin = part("skin")!;
  const input = part<HTMLInputElement>("input")!;
  const written = part("text");
  const end = part("end");
  const applyButton = part("apply");
  const removeButton = part("remove");
  const note = part("note");
  const status = part("status");
  watchInput(document);

  const read = (): PromoState => (root.dataset.state as PromoState | undefined) ?? "idle";
  let state = read();
  /** What stands on the page now. */
  let shown: { code: string; answer: PromoAnswer | null } = {
    code: state === "accepted" || root.dataset.note ? input.value : "",
    answer: options.answer ?? null,
  };
  /** Only the last question counts. */
  let turn = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const normalize = (text: string): string => (options.normalize ?? normalizeCode)(text);

  /* The pill -------------------------------------------------------------------------------------- */

  let widest = 0;
  let last = 0;
  let side = 1;
  const width = springValue(0, {
    pose(now) {
      const cut = `${Math.max(0, widest - now)}px`;
      return [
        [skin, { clipPath: side < 0 ? `inset(0px 0px 0px ${cut} round 999px)` : `inset(0px ${cut} 0px 0px round 999px)` }],
        ...(end ? ([[end, { transform: `translate3d(${(now - last) * side}px, 0, 0)` }]] as const) : []),
      ];
    },
  });
  const settle = (): void => {
    root.removeAttribute("data-active");
    for (const name of ["clip-path", "width"]) skin.style.removeProperty(name);
    end?.style.removeProperty("transform");
  };
  /** The state decides how wide the pill is; it gets there from the width it has at this moment. */
  const setState = (next: PromoState): void => {
    if (state === next) return;
    const [speed, before] = width.isMoving ? [width.velocity(), width.get()] : [0, pill.offsetWidth];
    const isGrowing = next === "editing" || next === "checking";
    state = next;
    root.dataset.state = next;
    input.readOnly = next === "checking";
    if (removeButton) removeButton.inert = next !== "accepted";
    if (next === "accepted") {
      if (written) written.textContent = input.value;
      // The field goes, so the keyboard goes on to the one thing that is left to press.
      const active = document.activeElement;
      if (active === input || applyButton?.contains(active)) moveFocus(removeButton);
    }
    input.hidden = next === "accepted";
    if (applyButton) {
      applyButton.inert = next === "idle" || next === "accepted";
      if (next === "checking") applyButton.setAttribute("aria-disabled", "true");
      else applyButton.removeAttribute("aria-disabled");
    }
    side = directionOf(root);
    last = pill.offsetWidth;
    if (last !== before) {
      widest = Math.max(before, last);
      root.setAttribute("data-active", "");
      skin.style.width = `${widest}px`;
      width.set(before);
      width.to(last, { velocity: speed, stiffness: isGrowing ? 300 : 340, damping: isGrowing ? 30 : 36, onRest: settle });
    }
    options.onStateChange?.(next);
  };

  /* The words ------------------------------------------------------------------------------------- */

  const say = (text: string): void => {
    if (status && status.textContent !== text) status.textContent = text;
  };
  const explain = (text: string, kind?: "refused" | "waiting" | "failed"): void => {
    if (kind) root.dataset.note = kind;
    else delete root.dataset.note;
    if (kind === "refused") input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
    if (note) swapText(note, text, { animation: "status" });
  };
  const refuse = (): void => {
    if (!options.isSilent) tick(20);
    if (!reducesMotion()) input.animate?.([0, -7, 6, -4, 3, -1, 0].map((x) => ({ translate: `${x}px` })) as Keyframe[], { duration: 340, easing: "ease-out" });
  };

  /* The discount and the amounts that follow from it ----------------------------------------------- */

  const lines = new Map<HTMLElement, { text: string; value: number }>();
  let isQueued = false;
  /** Until then the row has not come out yet. */
  let amountsFrom = 0;
  /** Words that wait for their turn. */
  const turns = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
  const change = (element: HTMLElement, text: string, value: number | undefined, delay: number): void => {
    clearTimeout(turns.get(element));
    turns.delete(element);
    const turn = (): void => {
      turns.delete(element);
      if (/\d/.test(text) && /\d/.test(element.textContent ?? "")) {
        stopTextSwap(element);
        rollNumber(element, text, { value, motion: "step", stagger: NEXT_DIGIT, decimal: options.decimal });
      } else {
        stopNumberRoll(element);
        swapText(element, text, { animation: "status" });
      }
    };
    if (delay > 0 && !reducesMotion()) turns.set(element, setTimeout(turn, delay));
    else turn();
  };
  const flush = (): void => {
    isQueued = false;
    if (state === "checking") return;
    const wait = Math.max(0, amountsFrom - performance.now());
    [...lines]
      .sort(([a], [b]) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      .forEach(([element, { text, value }], i) => change(element, text, value, wait + (wait ? i + 1 : i) * NEXT_AMOUNT));
    lines.clear();
  };
  const queue = (): void => {
    if (isQueued) return;
    isQueued = true;
    queueMicrotask(flush);
  };

  let leaving: Animation | undefined;
  let isRowDue = false;
  let rowTimer: ReturnType<typeof setTimeout> | undefined;
  const row = (): HTMLElement | null => part("discount");
  const others = (element: HTMLElement): HTMLElement[] =>
    ([...(element.parentElement?.children ?? [])] as HTMLElement[]).filter((other) => other !== element && !other.hidden);
  const offText = (answer: PromoAnswer & { status: "accepted" }): string =>
    answer.amount === undefined ? "" : (options.formatAmount?.(answer.amount) ?? String(answer.amount));
  const showRow = (code: string, answer: PromoAnswer & { status: "accepted" }): void => {
    const element = row();
    if (!element) return;
    const isThere = !element.hidden && !leaving;
    leaving?.cancel();
    leaving = undefined;
    const name = part("name");
    if (name) name.textContent = answer.label ?? code;
    const off = part("off");
    if (isThere) {
      if (off) change(off, offText(answer), answer.amount, 0);
      return;
    }
    isRowDue = true;
    if (off) {
      stopNumberRoll(off);
      off.textContent = offText(answer);
    }
    const come = (): void => {
      if (!isRowDue) return;
      glide(others(element), () => (element.hidden = false), { stiffness: 300, damping: 32, list: element.parentElement });
      if (reducesMotion() || !element.animate) return;
      const samples = springCurve(300, 30);
      const frames = samples.map((at) => ({ opacity: clamp(at * 1.4 - 0.2, 0, 1), transform: `translate3d(0, ${-7 * (1 - at)}px, 0)` }));
      animateAfter(element, 60, frames, { duration: samplesDuration(samples) });
    };
    clearTimeout(rowTimer);
    if (reducesMotion()) return come();
    amountsFrom = performance.now() + AMOUNTS;
    rowTimer = setTimeout(come, ROW);
  };
  const hideRow = (): void => {
    isRowDue = false;
    clearTimeout(rowTimer);
    amountsFrom = 0;
    const element = row();
    if (!element || element.hidden || leaving) return;
    const go = (): void => glide(others(element), () => (element.hidden = true), { stiffness: 300, damping: 32, list: element.parentElement });
    if (reducesMotion() || !element.animate) return go();
    const animation = element.animate([{}, { opacity: 0, transform: "translate3d(0, -7px, 0)" }], { duration: 110, easing: FAST, fill: "forwards" });
    leaving = animation;
    animation.onfinish = () => {
      if (leaving !== animation) return;
      leaving = undefined;
      go();
      animation.cancel();
    };
  };

  /* Answers --------------------------------------------------------------------------------------- */

  const clearTimers = (): void => clearTimeout(timer);
  const settleAnswer = (code: string, answer: PromoAnswer): void => {
    clearTimers();
    shown = { code, answer };
    if (input.value !== code) input.value = code;
    if (answer.status === "accepted") {
      const wasAccepted = state === "accepted";
      setState("accepted");
      explain("");
      say(options.acceptedText(code, offText(answer)));
      showRow(code, answer);
      if (!wasAccepted && !options.isSilent) tick(12);
    } else {
      const wasChecking = state === "checking";
      // The app took it back while the keyboard was on the button that goes.
      const wasOnRemove = Boolean(removeButton?.contains(document.activeElement)) && !usesPointer(document);
      setState("editing");
      if (wasOnRemove) moveFocus(input);
      hideRow();
      explain(answer.reason, answer.status);
      say(answer.reason);
      if (!wasChecking) return queue();
      refuse();
      // Ready to be corrected.
      if (root.contains(document.activeElement) || document.activeElement === document.body) moveFocus(input);
    }
    queue();
  };

  let isHushed = false;
  /** Focus that code moves opens nothing. */
  const hush = (move: () => void): void => {
    isHushed = true;
    move();
    isHushed = false;
  };
  const open = (): void => {
    if (state !== "idle") return;
    clearTimers();
    setState("editing");
  };
  const forget = (): void => {
    if (!shown.answer) return;
    shown = { code: "", answer: null };
    options.onAnswer?.("", null);
  };
  const close = (): void => {
    turn++;
    clearTimers();
    setState("idle");
    explain("");
    forget();
    // The letters are on their way out.
    timer = setTimeout(() => {
      if (state !== "idle") return;
      input.value = "";
      if (written) written.textContent = "";
    }, 180);
  };
  const fail = (error: unknown): void => {
    setState("editing");
    const text = options.failedText(error);
    explain(text, "failed");
    say(text);
    refuse();
    queue();
  };
  const apply = (): void => {
    if (state !== "editing") return;
    const code = normalize(input.value);
    if (!code) return moveFocus(input);
    input.value = code;
    const mine = ++turn;
    const since = performance.now();
    const settleAt = (then: () => void): void => {
      if (mine !== turn) return;
      clearTimers();
      timer = setTimeout(() => mine === turn && then(), Math.max(0, SHORTEST_WAIT - (performance.now() - since)));
    };
    const arrive = (given: PromoAnswer | null | undefined | void): void => {
      const answer = given ?? options.answer;
      if (!answer) return fail(new Error("onApply gave no answer"));
      settleAnswer(code, answer);
      options.onAnswer?.(code, answer);
    };
    let result: ReturnType<PromoCodeOptions["onApply"]>;
    const wait = (): void => {
      setState("checking");
      explain("");
      say(options.checkingText);
    };
    try {
      result = options.onApply(code);
    } catch (error) {
      return fail(error);
    }
    if (!(result instanceof Promise)) {
      // Known at once: no circle, but the same answer.
      wait();
      return arrive(result);
    }
    wait();
    result.then(
      (answer) => settleAt(() => arrive(answer)),
      (error: unknown) => settleAt(() => fail(error)),
    );
  };
  const remove = (): void => {
    if (state !== "accepted") return;
    const before = shown;
    const hadFocus = root.contains(document.activeElement);
    hideRow();
    close();
    say(options.removedText);
    queue();
    if (hadFocus && !usesPointer(document)) hush(() => moveFocus(input));
    const back = (error: unknown): void => {
      // Somebody has gone on already.
      if (state !== "idle" || !before.answer) return;
      settleAnswer(before.code, before.answer);
      options.onAnswer?.(before.code, before.answer);
      const text = options.removeFailedText(error);
      explain(text, "failed");
      say(text);
    };
    try {
      const result = options.onRemove?.(before.code);
      if (result instanceof Promise) result.catch(back);
    } catch (error) {
      back(error);
    }
  };

  /* Events ---------------------------------------------------------------------------------------- */

  let seen: Event | undefined;
  const handle = (event: Event): void => {
    if (event === seen) return;
    seen = event;
    const target = event.target as Element;
    if (event.type === "click") {
      if (applyButton?.contains(target)) apply();
      else if (removeButton?.contains(target)) remove();
      else if (target === input) open();
      return;
    }
    if (target !== input) {
      if (event.type === "focusout") leave();
      return;
    }
    if (event.type === "focusin") {
      if (!isHushed) open();
    } else if (event.type === "focusout") leave();
    else if (event.type === "input") {
      if ((event as InputEvent).isComposing) return;
      const text = normalize(input.value);
      if (text !== input.value) {
        const at = normalize(input.value.slice(0, input.selectionStart ?? undefined)).length;
        input.value = text;
        input.setSelectionRange(at, at);
      }
      open();
      if (root.dataset.note) {
        explain("");
        forget();
      }
    } else if (event.type === "keydown") {
      const { key, isComposing } = event as KeyboardEvent;
      if (isComposing) return;
      if (key === "Enter") {
        // Never sends the form around it.
        event.preventDefault();
        if (state === "idle") open();
        else apply();
      } else if (key === "Escape" && state === "editing") {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    }
  };
  /** Nothing was typed and somebody went on: the pill closes. */
  function leave(): void {
    setTimeout(() => {
      if (state === "editing" && !input.value && !pill.contains(document.activeElement)) close();
    }, 120);
  }
  const TYPES = ["focusin", "focusout", "input", "keydown", "click"];
  for (const type of TYPES) pill.addEventListener(type, handle);

  // The app may have changed its mind before this was attached, so what stands on the page decides what has to be shown.
  const { answer: given } = shown;
  const isThere =
    given?.status === "accepted"
      ? state === "accepted" &&
        isSame(part("name")?.textContent ?? given.label ?? shown.code, given.label ?? shown.code) &&
        isSame(part("off")?.textContent ?? offText(given), offText(given))
      : given && root.dataset.note === given.status && isSame(note?.textContent ?? given.reason, given.reason);
  if (!isThere) shown.answer = state === "accepted" || root.dataset.note ? { status: "waiting", reason: "" } : null;

  const self: PromoCodeController = {
    get state() {
      return state;
    },
    handle,
    open() {
      open();
      moveFocus(input);
    },
    apply,
    remove,
    show(code, answer) {
      if (state === "checking") return;
      const before = shown.answer;
      if (code === shown.code && (answer === before || JSON.stringify(answer) === JSON.stringify(before))) return;
      turn++;
      if (answer) return settleAnswer(code, answer);
      shown = { code: "", answer: null };
      hideRow();
      if (state === "accepted") {
        close();
        queue();
      } else explain("");
    },
    line(element, text, value) {
      if (isSame(element.textContent, text) && !lines.has(element)) return;
      lines.set(element, { text, value });
      queue();
    },
    destroy() {
      turn++;
      clearTimers();
      clearTimeout(rowTimer);
      for (const waiting of turns.values()) clearTimeout(waiting);
      width.stop();
      settle();
      leaving?.cancel();
      lines.clear();
      for (const type of TYPES) pill.removeEventListener(type, handle);
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  return self;
}
