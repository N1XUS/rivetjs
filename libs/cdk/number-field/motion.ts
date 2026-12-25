// Motion of a number that is stepped: a button that counts on while it is held, with the number above the finger, digits that roll
// on a step, a number that pushes against its limit, a label that is pulled sideways.
// Spec: docs/design/specs/2026-12-24-numbers-design.md.
// `NumberField` takes these as its `motion` prop and knows their types only: a field without them ships none of this.
import { holdTouch, reserveTouch, swallowClick } from "../gestures/touch.ts";
import { springValue, type SpringValue } from "../gestures/spring.ts";
import { clamp, isSideways, reducesMotion, setText } from "../gestures/utils.ts";
import { dropPicture, pictureOf, pixelOf, rollOver } from "../number/picture.ts";
import { portalHooks } from "../portal/index.tsx";

/** What a held button does to its field. */
export interface HeldNumber {
  /** `1` for the button that adds, `-1` for the one that takes away. */
  readonly direction: 1 | -1;
  /** The number now, `NaN` while the field is empty. */
  value(): number;
  /** The number now, as the field writes it. */
  text(): string;
  /** Adds or takes away `count` steps. It does not reach `stopBefore`. Returns whether there is room for more. */
  step(count: number, stopBefore?: number): boolean;
  /** Whether the field, not only this button, can be used. */
  isDisabled(): boolean;
}

export interface HoldNumberOptions extends Pick<HeldNumber, "text" | "isDisabled"> {
  readonly direction: 1 | -1;
  /** Does step number `n`: 0, 1, 2 … Returns whether there is more to do. */
  turn(n: number): boolean;
  /** How long the button is held until it counts, in ms. @default 350 */
  delay?: number;
  /** The pause after step number `n`, in ms. @default from 110 down to 45 */
  rest?: (n: number) => number;
  /** Class of the number above the finger. @default "rv-NumberLift" */
  class?: string;
  /** It counts now, or has stopped. */
  onCount?: (isCounting: boolean) => void;
}

export interface NumberHold {
  /** The press has counted: its end is not a step of its own. */
  readonly hasCounted: boolean;
  /** Lets go of the button. */
  end(): void;
}

/** What changed in a field, for the roll of its digits. */
export interface NumberChange {
  from: string;
  text: string;
  /** Unknown on a page that wakes up with this change. */
  previousValue: number | undefined;
  value: number;
  /** Decimal sign of the locale. */
  decimal: string;
}

export interface PulledNumber {
  /** Puts the number `count` steps from where it was when the pull began. */
  to(count: number): void;
  onPull?: (isPulling: boolean) => void;
}

/** The parts of the motion a `NumberField` can have. Leave one out and the field does without it. */
export interface NumberFieldMotion {
  /** Counting while a button is held, in place of the fixed rhythm of React Aria. */
  hold?: (press: PointerEvent, button: HTMLElement, number: HeldNumber) => NumberHold;
  /** A step, or a new number from outside. Not called for typing. */
  roll?: (input: HTMLInputElement, change: NumberChange) => void;
  /** Takes the picture of a roll away: the text changes in a way that is not a step. */
  settle?: (input: HTMLInputElement) => void;
  /** A step that had no room. */
  refuse?: (input: HTMLInputElement, direction: 1 | -1) => void;
  /** The label is pressed: pulled sideways it changes the number. */
  pull?: (press: PointerEvent, label: HTMLElement, number: PulledNumber) => void;
}

/** A finger that moves further than this before the button counts wants to scroll. */
const SLACK = 10;
/** The number stands this far above the button, and this far inside the screen. */
const ABOVE = 22;
const INSIDE = 8;
const RESTED = 0.3;

const restOf = (n: number): number => Math.max(45, 110 - n * 11);

/** Steps at once after `n` steps of a held button, for long ranges: 1, then 5, then 10. */
export const heldStep = (n: number): number => (n > 24 ? 10 : n > 10 ? 5 : 1);

/** A number pushes against its limit and comes back. `1`: there is no more, it goes up. */
export function nudgeNumber(element: HTMLElement, direction: 1 | -1): void {
  if (reducesMotion()) return;
  const y = -4 * direction;
  element.animate?.(
    [{ transform: "none" }, { transform: `translateY(${y}px)`, easing: "ease-out" }, { transform: `translateY(${-y * 0.3}px)` }, { transform: "none" }],
    { duration: 220, easing: "ease-out" },
  );
}

interface Lift {
  show(text: string): void;
  nudge(): void;
  hide(): void;
}

/** The numbers that are out, by button: pressed again, a button catches its own number on the way back. */
const lifts = new WeakMap<HTMLElement, Lift>();

/** The number above the finger. It grows out of the button and goes back into it. */
function liftFrom(button: HTMLElement, options: HoldNumberOptions): Lift {
  const known = lifts.get(button);
  if (known) return known;
  const document = button.ownerDocument;
  const host = document.createElement("div");
  const face = document.createElement("span");
  const text = document.createElement("span");
  host.setAttribute("aria-hidden", "true");
  // On the body, because fields stand in dialogs, cards and lists that cut off what leaves them.
  host.style.cssText = "position:fixed;inset:0 auto auto 0;z-index:2147483647;pointer-events:none;width:max-content;direction:ltr";
  face.className = options.class ?? "rv-NumberLift";
  face.style.display = "block";
  text.style.display = "inline-block";
  face.append(text);
  host.append(face);
  document.body.append(host);
  portalHooks.place?.(host, button);
  const pixel = pixelOf(host);
  host.style.width = "max-content";

  let isOut = false;
  let letters = -1;
  let way = 0;
  const out: SpringValue = springValue(0, {
    precision: 0.004,
    pose: (at) => [[face, { transform: `translateY(${way * (1 - at)}px) scale(${RESTED + (1 - RESTED) * at})`, opacity: clamp(at * 2.4 - 0.3, 0, 1) }]],
  });
  const stand = (): void => {
    const from = button.getBoundingClientRect();
    const px = (screen: number): string => `${screen / pixel}px`;
    // Its own size stays with the browser: the middle is right in any font, and with digits of different widths.
    host.style.transform = `translate(max(${px(INSIDE)}, min(${px(from.left + from.width / 2)} - 50%, ${px(document.documentElement.clientWidth - INSIDE)} - 100%)), max(${px(INSIDE)}, ${px(from.top - ABOVE)} - 100%))`;
    const at = host.getBoundingClientRect();
    way = (from.top + from.height / 2 - at.top - at.height / 2) / pixel;
  };
  const lift: Lift = {
    show(next) {
      setText(text, next);
      if (next.length !== letters) {
        letters = next.length;
        stand();
      }
      if (isOut) return;
      isOut = true;
      if (!out.isMoving) out.set(0);
      out.to(1, { stiffness: 576, damping: 48 });
    },
    nudge: () => nudgeNumber(text, options.direction),
    hide() {
      if (!isOut) return;
      isOut = false;
      out.to(0, {
        stiffness: 900,
        damping: 60,
        onRest() {
          lifts.delete(button);
          host.remove();
        },
      });
    },
  };
  lifts.set(button, lift);
  return lift;
}

/**
 * Counts on while a button is held, for one press: call it in `pointerdown`. A finger that has begun to count keeps the page still
 * and may drift off the button. It ends when the finger lifts or is taken away, when the page scrolls or loses the focus, when the
 * field is disabled and when the button leaves the page.
 */
export function holdNumber(press: PointerEvent, button: HTMLElement, options: HoldNumberOptions): NumberHold {
  const view = button.ownerDocument.defaultView!;
  const isFinger = press.pointerType !== "mouse";
  let isOver = false;
  let isCounting = false;
  let hasCounted = false;
  let isRefused = false;
  let count = 0;
  let lift: Lift | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const end = (): void => {
    if (isOver) return;
    isOver = true;
    clearTimeout(timer);
    listen("removeEventListener");
    lift?.hide();
    if (isCounting) options.onCount?.(false);
    isCounting = false;
  };
  const turn = (): void => {
    if (!button.isConnected || options.isDisabled()) return end();
    if (!isCounting) {
      isCounting = hasCounted = true;
      if (isFinger) button.ownerDocument.getSelection()?.removeAllRanges();
      options.onCount?.(true);
    }
    const hasMore = options.turn(count++);
    // The step may have taken the button away.
    if (isOver) return;
    if (isFinger) (lift ??= liftFrom(button, options)).show(options.text());
    if (!hasMore && !isRefused) lift?.nudge();
    isRefused = !hasMore;
    // At the limit it waits: there may be room again while the finger is still down.
    timer = setTimeout(turn, hasMore ? (options.rest ?? restOf)(count - 1) : 150);
  };
  const leave = (event: PointerEvent): void => {
    if (event.pointerId === press.pointerId) end();
  };
  const move = (event: PointerEvent): void => {
    if (event.pointerId !== press.pointerId) return;
    if (!isFinger && event.buttons === 0) return end();
    if (isFinger && !isCounting && Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) > SLACK) end();
  };
  const scroll = (event: Event): void => {
    if ((event.target as Node).contains(button)) end();
  };
  const stay = (event: Event): void => event.preventDefault();
  function listen(change: "addEventListener" | "removeEventListener"): void {
    view[change]("pointermove", move as EventListener, true);
    view[change]("pointerup", leave as EventListener, true);
    view[change]("pointercancel", leave as EventListener, true);
    view[change]("scroll", scroll, true);
    view[change]("blur", end);
    // The system menu of a long touch.
    view[change]("contextmenu", stay, true);
  }
  listen("addEventListener");
  // For the next press, if nothing did it earlier.
  reserveTouch(button);
  holdTouch(press, () => isCounting);
  // A press that was replayed has been held for a while already.
  const held = performance.now() - press.timeStamp;
  timer = setTimeout(turn, Math.max(0, (options.delay ?? 350) - (held > 0 ? held : 0)));
  return {
    get hasCounted() {
      return hasCounted;
    },
    end,
  };
}

/* The digits of a field. The input keeps its text, its caret and its focus; a picture of the text rolls above it. */

/** Rolls the digits of an input to the text it already has. */
export function rollInput(input: HTMLInputElement, change: NumberChange): void {
  if (change.from && change.text) rollOver(input, [change], change.decimal);
  else dropPicture(input);
}

export const settleInput: (input: HTMLInputElement) => void = dropPicture;

/** The number of an input pushes against its limit. */
export function nudgeInput(input: HTMLInputElement, direction: 1 | -1): void {
  nudgeNumber((pictureOf(input)?.firstElementChild as HTMLElement | null | undefined) ?? input, direction);
}

/** Pixels a label is pulled for one step. */
const PULL = 3;

/** Pulls a number by its label, for one press: call it in `pointerdown`. Up and down the finger scrolls the page. */
export function pullNumber(press: PointerEvent, label: HTMLElement, number: PulledNumber): void {
  if (press.button !== 0 || !press.isPrimary) return;
  const view = label.ownerDocument.defaultView!;
  let isPulling = false;
  let last = 0;
  const isMine = (dx: number, dy: number): boolean => isPulling || (Math.abs(dx) > 4 && isSideways(dx, dy));
  const move = (event: PointerEvent): void => {
    if (event.pointerId !== press.pointerId) return;
    const dx = event.clientX - press.clientX;
    if (!isPulling) {
      if (!isMine(dx, event.clientY - press.clientY)) return;
      isPulling = true;
      number.onPull?.(true);
    }
    const count = Math.round(dx / PULL);
    if (count !== last) number.to((last = count));
  };
  const end = (event: PointerEvent): void => {
    if (event.pointerId !== press.pointerId) return;
    for (const [type, listener] of listeners) view.removeEventListener(type, listener as EventListener, true);
    if (!isPulling) return;
    number.onPull?.(false);
    // The click of a label puts the caret into its field: not after a pull.
    const clicks = swallowClick(label);
    clicks.arm();
    setTimeout(clicks.destroy, 400);
  };
  const listeners = [
    ["pointermove", move],
    ["pointerup", end],
    ["pointercancel", end],
  ] as const;
  for (const [type, listener] of listeners) view.addEventListener(type, listener as EventListener, true);
  // Text under a mouse would be selected.
  if (press.pointerType === "mouse") press.preventDefault();
  holdTouch(press, isMine);
}
