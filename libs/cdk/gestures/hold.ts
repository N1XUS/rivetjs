// A finger that rests, then moves on without letting go.
import { watchInput } from "./focus.ts";
import { claimTouch, isEditable, swallowClick, type Gesture } from "./touch.ts";

export interface HoldOptions {
  /** How long the finger rests, in ms. @default 340 */
  delay?: number;
  /** Pixels the finger may tremble while it rests. @default 8 */
  slack?: number;
  canStart?: (event: PointerEvent) => boolean;
  /** The finger is down; the hold is not decided yet. */
  onPress?: (event: PointerEvent) => void;
  /** It rested long enough. The event is the press. */
  onHold: (event: PointerEvent) => void;
  /** It moves after the hold. `hasMoved`: more than a tremble since the press. */
  onMove?: (event: PointerEvent, hasMoved: boolean) => void;
  /** It left after the hold. A cancelled hold was taken by the system: keep what is open open. */
  onEnd?: (event: PointerEvent | undefined, end: { hasMoved: boolean; isCancelled: boolean }) => void;
  /** It left or moved on before the hold. */
  onAbandon?: () => void;
}

interface Press {
  event: PointerEvent;
  isHeld: boolean;
  hasMoved: boolean;
}

export function attachHold(element: HTMLElement, options: HoldOptions): Gesture {
  const { delay = 340, slack = 8, canStart, onPress, onHold, onMove, onEnd, onAbandon } = options;
  const view = element.ownerDocument.defaultView!;
  const clicks = swallowClick(element);
  watchInput(element.ownerDocument);
  const release = claimTouch(element, () => press?.isHeld === true);
  let press: Press | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let seen: PointerEvent | undefined;

  const listen = (isOn: boolean): void => {
    const change = isOn ? "addEventListener" : "removeEventListener";
    view[change]("pointermove", move as EventListener);
    view[change]("pointerup", up as EventListener);
    view[change]("pointercancel", up as EventListener);
  };
  const finish = (event: PointerEvent | undefined, isCancelled: boolean): void => {
    const last = press;
    if (!last) return;
    press = undefined;
    clearTimeout(timer);
    listen(false);
    if (!last.isHeld) return onAbandon?.();
    if (!isCancelled) clicks.arm();
    onEnd?.(event, { hasMoved: last.hasMoved, isCancelled });
  };
  const down = (event: PointerEvent): void => {
    if (event === seen) return;
    seen = event;
    // With the control key it is the right click of a Mac.
    if (event.button !== 0 || !event.isPrimary || (event.ctrlKey && event.pointerType === "mouse")) return;
    clicks.disarm();
    finish(undefined, true);
    if (isEditable(event.target) || canStart?.(event) === false) return;
    const next: Press = { event, isHeld: false, hasMoved: false };
    press = next;
    listen(true);
    onPress?.(event);
    // A press that was replayed has rested for a while already.
    const rested = Math.max(0, performance.now() - event.timeStamp);
    timer = setTimeout(
      () => {
        if (press !== next) return;
        next.isHeld = true;
        element.ownerDocument.getSelection()?.removeAllRanges();
        onHold(event);
      },
      Math.max(0, delay - (Number.isFinite(rested) ? rested : 0)),
    );
  };
  function move(event: PointerEvent): void {
    if (press?.event.pointerId !== event.pointerId) return;
    if (event.pointerType === "mouse" && event.buttons === 0) return finish(event, true);
    if (Math.hypot(event.clientX - press.event.clientX, event.clientY - press.event.clientY) > slack) {
      if (!press.isHeld) return finish(event, true);
      press.hasMoved = true;
    }
    if (press.isHeld) onMove?.(event, press.hasMoved);
  }
  function up(event: PointerEvent): void {
    if (press?.event.pointerId === event.pointerId) finish(event, event.type === "pointercancel");
  }
  /** The system menu of a long touch. A right click keeps its menu. */
  const menu = (event: Event): void => {
    if (press) event.preventDefault();
  };
  element.addEventListener("pointerdown", down);
  element.addEventListener("contextmenu", menu);
  element.addEventListener("dragstart", menu);
  return {
    press: down,
    cancel: () => finish(undefined, true),
    destroy() {
      finish(undefined, true);
      release();
      clicks.destroy();
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("contextmenu", menu);
      element.removeEventListener("dragstart", menu);
    },
  };
}
