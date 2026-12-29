// Who gets a touch: the page (it scrolls) or the gesture.

/**
 * Keeps the page still while a touch belongs to a gesture. `touch-action` decides when the finger lands; this decides while it
 * moves, which `touch-action` cannot: a swipe that started sideways must not begin to scroll when the thumb drifts.
 *
 * Attach it before the touch begins, or use `holdTouch`: iOS asks for the listeners once, when the finger lands.
 *
 * @returns stops it.
 */
export function claimTouch(element: HTMLElement, isMine: (dx: number, dy: number, event: TouchEvent) => boolean): () => void {
  let from: { x: number; y: number } | undefined;
  const start = (event: TouchEvent): void => {
    const touch = event.touches[0];
    if (touch && event.touches.length === 1) from = { x: touch.clientX, y: touch.clientY };
  };
  const move = (event: TouchEvent): void => {
    const touch = event.touches[0];
    if (!touch || !event.cancelable) return;
    if (isMine(touch.clientX - (from?.x ?? touch.clientX), touch.clientY - (from?.y ?? touch.clientY), event)) event.preventDefault();
  };
  element.addEventListener("touchstart", start, { passive: true });
  element.addEventListener("touchmove", move, { passive: false });
  return () => {
    element.removeEventListener("touchstart", start);
    element.removeEventListener("touchmove", move);
  };
}

/**
 * The same for one press, asked for in its `pointerdown`: iOS sends that before it decides who listens to the touch, so nothing has
 * to be attached earlier and a page that starts with this touch is covered as well. Lets go when the finger lifts.
 */
export function holdTouch(press: PointerEvent, isMine: (dx: number, dy: number) => boolean): void {
  const target = press.composedPath()[0] ?? press.target;
  if (!target) return;
  const move = (event: Event): void => {
    const { touches } = event as TouchEvent;
    const touch = touches[0];
    if (!touch || touches.length > 1 || !event.cancelable) return;
    if (isMine(touch.clientX - press.clientX, touch.clientY - press.clientY)) event.preventDefault();
  };
  // `touchstart`: the end of a touch that was over before the page woke up never arrives.
  const ends = ["touchend", "touchcancel", "touchstart"];
  const stop = (event: Event): void => {
    const { touches } = event as TouchEvent;
    const touch = touches[0];
    // The `touchstart` of this very press comes after its `pointerdown`.
    if (touches.length > 1 || (event.type === "touchstart" && touch?.clientX === press.clientX && touch.clientY === press.clientY)) return;
    target.removeEventListener("touchmove", move);
    for (const type of ends) target.removeEventListener(type, stop);
  };
  target.addEventListener("touchmove", move, { passive: false });
  for (const type of ends) target.addEventListener(type, stop, { passive: true });
}

const ask = (): void => {};

/**
 * Chrome looks who may stop a scroll before it sends `pointerdown`, so `holdTouch` alone is too late there, unless `touch-action`
 * already keeps the page from scrolling that way. For an element that also lets the page scroll (a button that can be held): call
 * this once it is there. Calling it again changes nothing, and it goes with the element.
 */
export function reserveTouch(element: HTMLElement): void {
  element.addEventListener("touchmove", ask, { passive: false });
}

/** A press that began in one of these belongs to the control. */
export const isEditable = (target: EventTarget | null): boolean =>
  target instanceof Element &&
  target.closest(
    "input:not([type=button], [type=checkbox], [type=radio]), textarea, select, [contenteditable]:not([contenteditable=false]), [data-no-drag]",
  ) !== null;

const CONTROL =
  "a, button, input, select, textarea, label, summary, [contenteditable]:not([contenteditable=false]), [data-no-drag], " +
  "[role=button], [role=link], [role=switch], [role=checkbox], [role=radio], [role=slider], [role=tab], [role=option], [role=menuitem]";

/**
 * The control inside `within` that an event is for, or `null`. `within` itself does not count, nor does what stands around it. Content
 * of an app keeps its presses this way: a gesture that covers an area starts only where there is no control.
 */
export function controlIn(target: EventTarget | null, within: Element): Element | null {
  const control = target instanceof Element ? target.closest(CONTROL) : null;
  return control && control !== within && within.contains(control) ? control : null;
}

/** Whether an element needs the arrow keys itself: a text field, a slider, a list. Keys heard further out leave them alone. */
export const usesArrows = (target: EventTarget | null): boolean =>
  target instanceof Element &&
  target.closest(
    "input:not([type=button], [type=checkbox], [type=submit], [type=reset]), textarea, select, [contenteditable]:not([contenteditable=false]), " +
      "[role=slider], [role=spinbutton], [role=radio], [role=tab], [role=option], [role=menuitem], [role=listbox], [role=combobox], [role=textbox]",
  ) !== null;

/** A gesture attached to an element. */
export interface Gesture {
  /**
   * Takes a press that began before the gesture was attached. On a page that starts with the first touch, that touch is the
   * press. A press the element already saw is ignored, so a `pointerdown` handler may always pass its event on.
   */
  press(event: PointerEvent): void;
  /** Lets go of the finger, as if the system had taken it away. */
  cancel(): void;
  destroy(): void;
}

/** The click that follows a drag or a hold is not a click. A click from the keyboard always is. */
export function swallowClick(element: HTMLElement): { arm(): void; disarm(): void; destroy(): void } {
  let isArmed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const click = (event: MouseEvent): void => {
    if (!isArmed || event.detail === 0) return;
    isArmed = false;
    event.preventDefault();
    event.stopPropagation();
  };
  element.addEventListener("click", click, true);
  return {
    arm() {
      isArmed = true;
      clearTimeout(timer);
      timer = setTimeout(() => (isArmed = false), 400);
    },
    disarm() {
      isArmed = false;
    },
    destroy() {
      clearTimeout(timer);
      element.removeEventListener("click", click, true);
    },
  };
}
