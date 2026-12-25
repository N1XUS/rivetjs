// An amount somebody types on a keypad and sends. Reads its parts by attribute, so any markup works:
//   [data-amount-input]
//     [data-amount-value]                     the space for the number; it sinks under the mark when the amount is sent
//       [data-amount-fit]                     gets smaller when the number does not fit
//         [data-amount-text]                  the number, one text node
//       input[data-amount-field]              the real field over it: name, paste, keys, forms
//     [data-amount-note]                      optional: what stands under the number; cannot be used while sending
//     [data-amount-pad] > [data-amount-key]   optional: "0" to "9", "." and "back"
//     [data-amount-send] > [data-amount-face] optional: the button and what it looks like. Three boxes in one another, each as big as the
//                                             button: [data-amount-cut] and in it [data-amount-cut], rounded, overflow: hidden, the
//                                             inner one with the color; in that [data-amount-body] with the words
//     [data-amount-halo]                      optional: a ring that spreads from the mark
//     [data-amount-result] > *                optional: the words under the amount; [data-amount-left] in it gets the balance
//     [data-amount-done] > [data-amount-fill] optional: closes the result; the fill shows when it closes by itself
// State on the root: data-state="sending | sent", data-closing while the mark is on its way back, data-over, data-empty, data-failed.
import { clamp, directionOf, moveFocus, reducesMotion, springCurve, samplesDuration, springValue, tick, waitFirst } from "../gestures/index.tsx";
import {
  amountText,
  cleanAmount,
  currencyDigits,
  decimalSign,
  formatMoney,
  formatTyped,
  readAmount,
  typeAmount,
  type AmountText,
  type MoneyFormat,
} from "../money/index.tsx";
import { rollNumber, stopNumberRoll } from "../text-transition/index.tsx";

export type AmountInputState = "idle" | "sending" | "sent";

export interface AmountInputOptions extends MoneyFormat {
  /** What there is to send, in the smallest unit. More than that cannot be sent. */
  balance?: number;
  /** Digits before the decimal sign. @default 7 */
  maxLength?: number;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  /** Every key. `amount` is in the smallest unit, `text` what was typed: `"12."`. */
  onChange?: (amount: number, text: AmountText) => void;
  /** Runs once per press. The button waits for the promise; a rejected one keeps the amount and gives the button back. */
  onSend?: (amount: number) => unknown;
  /** `error` comes with `"idle"` after a rejected promise. */
  onStateChange?: (state: AmountInputState, error?: unknown) => void;
  /** Milliseconds until the result closes by itself; `0` leaves that to the person. @default 4200 */
  closeAfter?: number;
}

export interface AmountInputController {
  readonly amount: number;
  readonly text: AmountText;
  readonly state: AmountInputState;
  /** `pointerdown` or `click` on the keypad. */
  press(event: Event): void;
  /** `input` of the field. */
  input(): void;
  /** One key: `"0"` to `"9"`, `"."`, `"back"`. */
  type(key: string): void;
  /** A whole amount at once, as if it had been typed: a preset, or all there is. */
  take(amount: number): void;
  /** Someone else changed the amount: it is shown and not reported. */
  show(amount: number): void;
  /** Currency, language, balance or `isDisabled` changed. */
  refresh(): void;
  send(): void;
  /** Closes the result, ready for the next amount. */
  close(): void;
  destroy(): void;
}

/** A finger that moves further than this is not on its key any more. */
const SLACK = { touch: 12, mouse: 24 };
/** Holding delete: until it repeats, and from one to the next. */
const HOLD = 420;
const REPEAT = 70;
/** How long the circle waits at least, so that a quick answer does not flash. */
const SHORTEST_WAIT = 600;
/** Until the button starts to fill. */
const FILL_DELAY = 700;
/** How long "Done" takes to go. */
const LEAVE = 140;
/** Between two numbers that change with the same step. */
const LEFT_DELAY = 420;

const controllers = new WeakMap<HTMLElement, AmountInputController>();

export function attachAmountInput(root: HTMLElement, options: AmountInputOptions): AmountInputController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const document = root.ownerDocument;
  const view = document.defaultView!;
  const part = <T extends HTMLElement = HTMLElement>(name: string): T | null => root.querySelector<T>(`[data-amount-${name}]`);
  const value = part("value")!;
  const fit = part("fit")!;
  const number = part("text")!;
  const field = part<HTMLInputElement>("field")!;
  const note = part("note");
  const pad = part("pad");
  const button = part<HTMLButtonElement>("send");
  const cuts = [...root.querySelectorAll<HTMLElement>("[data-amount-cut], [data-amount-body]")];
  const halo = part("halo");
  const result = part("result");
  const left = part("left");
  const done = part<HTMLButtonElement>("done");
  const fill = part("fill");

  let state: AmountInputState = "idle";
  let run = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let text: AmountText = cleanAmount(field.value, { ...limits(), locale: options.locale });

  function limits() {
    return { digits: currencyDigits(options.currency), maxLength: options.maxLength };
  }
  const buzz = (ms: number): void => {
    if (!options.isSilent) tick(ms);
  };
  const amountOf = (): number => readAmount(text, options.currency);
  const isOver = (): boolean => options.balance !== undefined && amountOf() > options.balance;
  const isReady = (): boolean => !options.isDisabled && amountOf() > 0 && !isOver();

  /* The number */

  const size = springValue(1, { precision: 0.004, pose: (scale) => [[fit, { transform: scale === 1 ? "none" : `scale(${scale})` }]] });
  /** The text at its full size; the page may be zoomed or scaled around it. */
  const widthOfText = (): number => {
    const range = document.createRange();
    range.selectNodeContents(number.firstChild ?? number);
    const seen = fit.getBoundingClientRect().width / (fit.offsetWidth || 1) || 1;
    return range.getBoundingClientRect().width / seen;
  };
  const scaleNow = (): number => Math.min(1, value.clientWidth / (widthOfText() || 1));
  const write = (isAnimated: boolean): void => {
    const shown = formatTyped(text, options);
    if (isAnimated) rollNumber(number, shown, { motion: "step", align: "start", stagger: 18, decimal: decimalSign(options.locale), value: amountOf() });
    else {
      stopNumberRoll(number);
      if (number.textContent !== shown) number.textContent = shown;
    }
    const scale = scaleNow();
    if (isAnimated) size.to(scale, { stiffness: 300, damping: 28 });
    else size.set(scale);
    const typed = text.replace(".", decimalSign(options.locale));
    if (field.value !== typed) field.value = typed;
    mark();
  };
  const mark = (): void => {
    root.toggleAttribute("data-empty", !amountOf());
    root.toggleAttribute("data-over", isOver());
    field.setAttribute("aria-invalid", String(isOver()));
    if (button && state === "idle") button.disabled = !isReady();
  };
  const refuse = (): void => {
    buzz(20);
    if (!reducesMotion()) fit.animate?.([0, -7, 6, -4, 3, -1, 0].map((x) => ({ translate: `${x}px` })) as Keyframe[], { duration: 340, easing: "ease-out" });
  };
  const change = (next: AmountText | null): void => {
    if (next === null || next === text) return refuse();
    text = next;
    root.removeAttribute("data-failed");
    buzz(6);
    write(true);
    options.onChange?.(amountOf(), text);
  };
  const type = (key: string): void => {
    if (state !== "idle" || options.isDisabled) return;
    const at = pad?.querySelector(`[data-amount-key="${key}"]`);
    if (at) {
      at.setAttribute("data-hit", "");
      setTimeout(() => at.removeAttribute("data-hit"), 60);
    }
    change(typeAmount(text, key, limits()));
  };

  /* The keypad: a key counts when the finger lifts, so a scroll that begins on one types nothing. Every finger is followed on its own,
     for two thumbs that type fast. */

  const presses = new Map<number, { key: HTMLElement; x: number; y: number; isUsed: boolean }>();
  /** Keys whose finger has lifted: the click that follows is the same press. */
  const lifted = new Map<HTMLElement, number>();
  let hold: ReturnType<typeof setTimeout> | undefined;
  let seen: Event | undefined;
  const listen = (isOn: boolean): void => {
    const change = isOn ? "addEventListener" : "removeEventListener";
    view[change]("pointermove", move as EventListener);
    view[change]("pointerup", up as EventListener);
    view[change]("pointercancel", up as EventListener);
  };
  const drop = (id: number): void => {
    const held = presses.get(id);
    if (!held) return;
    presses.delete(id);
    lifted.set(held.key, performance.now());
    clearTimeout(hold);
    if (!presses.size) listen(false);
  };
  function move(event: PointerEvent): void {
    const held = presses.get(event.pointerId);
    if (held && Math.hypot(event.clientX - held.x, event.clientY - held.y) > (event.pointerType === "mouse" ? SLACK.mouse : SLACK.touch)) drop(event.pointerId);
  }
  function up(event: PointerEvent): void {
    const held = presses.get(event.pointerId);
    drop(event.pointerId);
    if (held && !held.isUsed && event.type === "pointerup") type(held.key.dataset.amountKey!);
  }
  const press = (event: Event): void => {
    if (event === seen) return;
    seen = event;
    const key = (event.target as Element).closest<HTMLElement>("[data-amount-key]");
    if (!key || !pad?.contains(key) || (key as HTMLButtonElement).disabled) return;
    if (event.type === "click") {
      const at = lifted.get(key);
      lifted.delete(key);
      // A keyboard, a screen reader, or a tap that ended before this code was here.
      if ((event as MouseEvent).detail === 0 || at === undefined || performance.now() - at > 800) {
        for (const [id, held] of presses) if (held.key === key) drop(id);
        lifted.delete(key);
        type(key.dataset.amountKey!);
      }
      return;
    }
    const { pointerId, clientX, clientY, button: which } = event as PointerEvent;
    if (which !== 0) return;
    if (!presses.size) listen(true);
    const held = { key, x: clientX, y: clientY, isUsed: false };
    presses.set(pointerId, held);
    clearTimeout(hold);
    if (key.dataset.amountKey === "back")
      hold = setTimeout(function again() {
        held.isUsed = true;
        if (!text) return;
        type("back");
        hold = setTimeout(again, REPEAT);
      }, HOLD);
  };
  pad?.addEventListener("pointerdown", press);
  pad?.addEventListener("click", press);
  /** A click on the number is a click into the field. A finger has the keypad. */
  const aim = (event: PointerEvent): void => {
    if (event.pointerType !== "mouse" || event.target === field || state !== "idle") return;
    event.preventDefault();
    field.focus({ preventScroll: true });
  };
  value.addEventListener("pointerdown", aim);

  /* Sending: the button closes to a circle and waits, rises as the mark, and comes back down as the button. The amount never leaves:
     it is the number that was typed. */

  let rise = 0;
  let fall = 0;
  const lift = springValue(0, {
    precision: 0.002,
    pose: (p) => [[button!, { transform: p ? `translate3d(0, ${p * rise}px, 0) scale(${1 + p * 0.23})` : "none" }]],
  });
  /** The outer frame cuts one end of the button, the inner one the other end: a circle is left. Transforms only, Safari draws a clip late. */
  const shut = springValue(0, {
    precision: 0.004,
    pose: (p) => {
      const way = clamp(p, 0, 1) * Math.max(0, ((cuts[0]?.offsetWidth ?? 0) - (cuts[0]?.offsetHeight ?? 0)) / 2);
      return cuts.map((element, i) => [element, { transform: way ? `translateX(${i === 1 ? -2 * way : way}px)` : "none" }] as const);
    },
  });
  const sink = springValue(0, {
    precision: 0.002,
    pose: (p) => [[value, { transform: p ? `translate3d(0, ${p * fall}px, 0) scale(${1 - p * 0.25})` : "none" }]],
  });
  const setState = (next: AmountInputState, error?: unknown): void => {
    state = next;
    if (next === "idle") root.removeAttribute("data-state");
    else root.setAttribute("data-state", next);
    const isBusy = next !== "idle";
    for (const element of [pad, note]) if (element) element.inert = isBusy;
    field.readOnly = isBusy;
    if (button) {
      button.tabIndex = next === "sent" ? -1 : 0;
      if (isBusy) button.setAttribute("aria-disabled", "true");
      else button.removeAttribute("aria-disabled");
    }
    options.onStateChange?.(next, error);
  };
  /** Top edge inside the root as it is laid out, wherever the markup puts a positioned wrapper. */
  const topOf = (element: HTMLElement): number => {
    let top = 0;
    for (let at: Element | null = element; at instanceof view.HTMLElement && at !== root && root.contains(at); at = at.offsetParent) top += at.offsetTop;
    return top;
  };
  /** Where the mark, the amount and the words stand: one group in the middle, between the top of the number's space and the last button. */
  const lay = (): void => {
    const mark = button!.offsetHeight * 1.23;
    const words = result?.offsetHeight ?? 0;
    const amount = value.offsetHeight ? number.offsetHeight * 0.75 : 0;
    const from = topOf(value);
    const top = from + Math.max(8, (topOf(done ?? button!) - from - (mark + 20 + amount + 12 + words)) / 2);
    const middle = top + mark / 2;
    rise = middle - (topOf(button!) + button!.offsetHeight / 2);
    fall = top + mark + 20 + amount / 2 - (from + value.offsetHeight / 2);
    if (result) result.style.top = `${top + mark + 20 + amount + 12}px`;
    if (halo) halo.style.top = `${middle}px`;
  };
  const appear = (element: Element | null, from: number, wait: number): void => {
    if (!element || reducesMotion()) return;
    const samples = springCurve(300, 28);
    const frames = samples.map((at) => ({ opacity: clamp(at, 0, 1), transform: `translate3d(0, ${from * (1 - at)}px, 0)` }));
    element.animate?.(...waitFirst(frames, samplesDuration(samples), wait));
  };

  const succeed = (amount: number, before: number | undefined): void => {
    const hadFocus = button!.contains(document.activeElement);
    // The app may have booked it already.
    const after = options.balance !== before ? options.balance : before === undefined ? undefined : before - amount;
    if (left) {
      stopNumberRoll(left);
      left.textContent = before === undefined ? "" : formatMoney(before, options);
    }
    going?.cancel();
    if (done) done.hidden = false;
    lay();
    setState("sent");
    buzz(20);
    lift.to(1, { stiffness: 210, damping: 21 });
    sink.to(1, { stiffness: 230, damping: 27 });
    if (!reducesMotion())
      halo?.animate?.(
        ...waitFirst(
          [
            // Not seen before it starts.
            { opacity: 0, transform: "scale(1)" },
            { opacity: 0.28, transform: "scale(1)", offset: (LEFT_DELAY - 10) / (LEFT_DELAY + 610), easing: "cubic-bezier(0.2, 0.6, 0.3, 1)" },
            { opacity: 0, transform: "scale(2.1)" },
          ],
          620,
          LEFT_DELAY - 10,
        ),
      );
    [...(result?.children ?? [])].forEach((line, i) => appear(line, 10, 170 + i * 60));
    if (left && after !== undefined)
      rollNumber(left, formatMoney(after, options), {
        motion: "step",
        delay: LEFT_DELAY,
        stagger: 34,
        decimal: decimalSign(options.locale),
        value: after,
        previousValue: before,
      });
    appear(done, 12, 330);
    if (hadFocus && done) moveFocus(done);
    count();
  };
  const fail = (error: unknown): void => {
    root.setAttribute("data-failed", "");
    setState("idle", error);
    mark();
    shut.to(0, { stiffness: 260, damping: 26, onRest: tidy });
    refuse();
  };
  const tidy = (): void => {
    if (state !== "idle") return;
    root.removeAttribute("data-closing");
    for (const element of [...cuts, button, value]) element?.style.removeProperty("transform");
  };
  const send = (): void => {
    if (state !== "idle" || !isReady() || !options.onSend) return;
    const amount = amountOf();
    const before = options.balance;
    root.removeAttribute("data-failed");
    clearTimeout(timer);
    setState("sending");
    buzz(12);
    if (cuts.length) shut.to(1, { stiffness: 260, damping: 27 });
    const mine = ++run;
    const since = performance.now();
    const settle = (then: () => void): void => {
      if (mine !== run) return;
      timer = setTimeout(() => mine === run && then(), Math.max(0, SHORTEST_WAIT - (performance.now() - since)));
    };
    // Called right here, not in a promise: a payment sheet needs the press that is still going on.
    try {
      Promise.resolve(options.onSend(amount)).then(
        () => settle(() => succeed(amount, before)),
        (error: unknown) => settle(() => fail(error)),
      );
    } catch (error) {
      settle(() => fail(error));
    }
  };

  /* The result closes by itself, but not under somebody's eyes: a mouse that moves on it, keyboard focus and a hidden tab hold it. A
     mouse that only rests there does not count, it is still where Send was. */

  let filling: Animation | undefined;
  /** "Done" on its way out. */
  let going: Animation | undefined;
  let isHeld = false;
  let rest: [number, number] | undefined;
  const hush = (): void => {
    if (!filling || filling.playState === "finished") return;
    if (isHeld || done!.matches(":focus-visible") || document.hidden) filling.pause();
    else filling.play();
  };
  const hover = (event: PointerEvent): void => {
    if (event.pointerType !== "mouse" || isHeld) return;
    rest ??= [event.clientX, event.clientY];
    if (Math.hypot(event.clientX - rest[0], event.clientY - rest[1]) <= 5) return;
    isHeld = true;
    hush();
  };
  const leave = (): void => {
    rest = undefined;
    isHeld = false;
    hush();
  };
  const watch = (isOn: boolean): void => {
    const change = isOn ? "addEventListener" : "removeEventListener";
    done?.[change]("pointermove", hover as EventListener);
    done?.[change]("pointerleave", leave);
    done?.[change]("focus", hush);
    done?.[change]("blur", hush);
    document[change]("visibilitychange", hush);
  };
  const count = (): void => {
    const time = options.closeAfter ?? 4200;
    // Somebody who asked for less motion does not get a page that changes on its own.
    if (!fill?.animate || !time || reducesMotion()) return;
    watch(true);
    const [frames, timing] = waitFirst([{ transform: `translateX(${directionOf(root) * -101}%)` }, { transform: "none" }], time, FILL_DELAY);
    filling = fill.animate(frames, { ...timing, fill: "both" });
    filling.onfinish = close;
    hush();
  };
  function close(): void {
    if (state !== "sent") return;
    const hadFocus = document.activeElement === done;
    leaveDone();
    watch(false);
    leave();
    text = "";
    root.setAttribute("data-closing", "");
    setState("idle");
    lift.to(0, { stiffness: 380, damping: 36 });
    sink.to(0, { stiffness: 260, damping: 30 });
    clearTimeout(timer);
    timer = setTimeout(() => shut.to(0, { stiffness: 260, damping: 26, onRest: tidy }), reducesMotion() ? 0 : 190);
    write(true);
    options.onChange?.(0, text);
    if (hadFocus) moveFocus(field);
  }
  /** "Done" fades as it is, with its fill, under the button that comes back. */
  const leaveDone = (): void => {
    const filled = filling;
    filling = undefined;
    if (filled) filled.onfinish = null;
    filled?.pause();
    const end = (): void => {
      going = undefined;
      filled?.cancel();
      if (done && state !== "sent") done.hidden = true;
    };
    if (!done?.animate || reducesMotion()) return end();
    going = done.animate([{ opacity: 1 }, { opacity: 0 }], { duration: LEAVE, fill: "forwards" });
    const mine = going;
    going.onfinish = () => {
      end();
      mine.cancel();
    };
    going.oncancel = () => {
      mine.onfinish = null;
      filled?.cancel();
    };
  };
  done?.addEventListener("click", close);

  /** Turning the phone while something is in the air: everything goes to its place. */
  let width = value.clientWidth;
  const sizes =
    typeof ResizeObserver === "function"
      ? new ResizeObserver(() => {
          if (value.clientWidth === width) return;
          width = value.clientWidth;
          size.set(scaleNow());
          if (state === "idle" || !cuts.length) return;
          shut.set(1);
          if (state !== "sent") return;
          lay();
          lift.set(1);
          sink.set(1);
        })
      : undefined;

  const self: AmountInputController = {
    get amount() {
      return amountOf();
    },
    get text() {
      return text;
    },
    get state() {
      return state;
    },
    press,
    input() {
      if (state !== "idle" || options.isDisabled) return write(false);
      const next = cleanAmount(field.value, { ...limits(), locale: options.locale });
      if (next === text) write(true);
      change(next);
    },
    type,
    take(amount) {
      if (amount === amountOf() || state !== "idle" || options.isDisabled) return;
      change(amountText(amount, options.currency));
    },
    show(amount) {
      if (amount === amountOf() || state !== "idle") return;
      text = amountText(amount, options.currency);
      write(true);
    },
    refresh() {
      text = cleanAmount(text, { ...limits(), locale: "en-US" });
      if (state === "idle") write(false);
    },
    send,
    close,
    destroy() {
      run++;
      clearTimeout(timer);
      clearTimeout(hold);
      listen(false);
      watch(false);
      filling?.cancel();
      going?.cancel();
      sizes?.disconnect();
      for (const spring of [size, lift, shut, sink]) spring.stop();
      stopNumberRoll(number);
      if (left) stopNumberRoll(left);
      pad?.removeEventListener("pointerdown", press);
      pad?.removeEventListener("click", press);
      value.removeEventListener("pointerdown", aim);
      done?.removeEventListener("click", close);
      controllers.delete(root);
    },
  };
  // The server made a long number fit by its length; from here on it is measured.
  root.style.setProperty("--amount-input-length", "0");
  size.set(scaleNow());
  mark();
  sizes?.observe(value);
  controllers.set(root, self);
  return self;
}
