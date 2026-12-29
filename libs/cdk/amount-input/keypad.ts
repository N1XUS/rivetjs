import type { AmountParts } from "./parts.ts";

/** A finger that moves further than this is not on its key any more. */
const SLACK = { touch: 12, mouse: 24 };
const FIRST_REPEAT = 420;
const NEXT_REPEAT = 70;
/** A click this long after its press can only be another one. */
const CLICK_DELAY = 800;
const HIT = 60;

/** One finger that is on a key right now. */
interface Press {
  /** The key the finger came down on. */
  key: HTMLElement;
  /** Where the finger came down, from the left of the window. */
  x: number;
  /** Where the finger came down, from the top of the window. */
  y: number;
  /** Whether holding it has typed already, so that lifting does not. */
  isUsed: boolean;
}

/** What the keypad needs from the amount to type into it. */
interface KeypadActions {
  /** Types the key with this name. */
  type(key: string): void;
  /** Tells whether there is still something to delete. */
  hasText(): boolean;
}

/**
 * Turns presses into keys. A key counts when the finger lifts, so a scroll that begins on one types nothing. Every finger is
 * followed on its own, for two thumbs that type fast.
 */
export function createKeypad(view: Window, parts: AmountParts, { type, hasText }: KeypadActions) {
  const presses = new Map<number, Press>();
  /** When the finger left a key: the click that follows is the same press. */
  const liftedAt = new Map<HTMLElement, number>();
  let repeat: ReturnType<typeof setTimeout> | undefined;
  let last: Event | undefined;

  /** Follows the fingers everywhere on the page, as long as one is down. */
  const follow = (isOn: boolean): void => {
    const change = isOn ? "addEventListener" : "removeEventListener";
    view[change]("pointermove", onMove as EventListener);
    view[change]("pointerup", onLift as EventListener);
    view[change]("pointercancel", onLift as EventListener);
  };

  /** Forgets a finger, because it lifted or left its key. */
  const release = (id: number): void => {
    const press = presses.get(id);
    if (!press) return;
    presses.delete(id);
    liftedAt.set(press.key, performance.now());
    clearTimeout(repeat);
    if (!presses.size) follow(false);
  };

  /** Releases a finger that has moved too far from its key. */
  function onMove(event: PointerEvent): void {
    const press = presses.get(event.pointerId);
    if (!press) return;
    const slack = event.pointerType === "mouse" ? SLACK.mouse : SLACK.touch;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > slack) release(event.pointerId);
  }

  /** Types the key a finger lifts from. */
  function onLift(event: PointerEvent): void {
    const press = presses.get(event.pointerId);
    release(event.pointerId);
    if (press && !press.isUsed && event.type === "pointerup") type(press.key.dataset.amountKey!);
  }

  /** Starts to follow a finger, and to delete again and again while it holds the delete key. */
  const onDown = (key: HTMLElement, { button, clientX, clientY, pointerId }: PointerEvent): void => {
    if (button !== 0) return;
    if (!presses.size) follow(true);
    const press: Press = { key, x: clientX, y: clientY, isUsed: false };
    presses.set(pointerId, press);
    clearTimeout(repeat);
    if (key.dataset.amountKey !== "back") return;
    /** Deletes one more digit, until nothing is left. */
    const deleteNext = (): void => {
      press.isUsed = true;
      if (!hasText()) return;
      type("back");
      repeat = setTimeout(deleteNext, NEXT_REPEAT);
    };
    repeat = setTimeout(deleteNext, FIRST_REPEAT);
  };

  /** Types for a click without a press: a keyboard, a screen reader, or a tap that ended before this code was here. */
  const onClick = (key: HTMLElement, event: MouseEvent): void => {
    const lifted = liftedAt.get(key);
    liftedAt.delete(key);
    const hadPress = lifted !== undefined && performance.now() - lifted <= CLICK_DELAY;
    if (hadPress && event.detail !== 0) return;
    for (const [id, press] of presses) if (press.key === key) release(id);
    liftedAt.delete(key);
    type(key.dataset.amountKey!);
  };

  return {
    /** Takes a `pointerdown` or `click` event, once, when it is on a key that can be pressed. */
    press(event: Event): void {
      if (event === last) return;
      last = event;
      const key = (event.target as Element).closest<HTMLButtonElement>("[data-amount-key]");
      if (!key || !parts.pad?.contains(key) || key.disabled) return;
      if (event.type === "click") onClick(key, event as MouseEvent);
      else onDown(key, event as PointerEvent);
    },

    /** Lights a key up for a moment, also when a keyboard typed it. */
    flash(name: string): void {
      const key = parts.pad?.querySelector(`[data-amount-key="${CSS.escape(name)}"]`);
      if (!key) return;
      key.setAttribute("data-hit", "");
      setTimeout(() => key.removeAttribute("data-hit"), HIT);
    },

    /** Lets go of all fingers and of the repeated delete. */
    destroy(): void {
      clearTimeout(repeat);
      follow(false);
    },
  };
}
