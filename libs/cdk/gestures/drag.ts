// One finger that drags. Decides after a few pixels whether the movement is along the axis; the page keeps the other axis.
import { watchInput } from "./focus.ts";
import { claimTouch, isEditable, swallowClick, type Gesture } from "./touch.ts";
import { isSideways } from "./utils.ts";

export interface DragEnd {
  /** Distance from where the drag started. `0` when cancelled. */
  x: number;
  y: number;
  /** Speed in pixels per second. `0` when cancelled. */
  vx: number;
  vy: number;
  /** A call came in, the page scrolled, the element went away. Go back to where it was. */
  isCancelled: boolean;
}

export interface DragOptions {
  /** Only movement along this axis starts the drag. Without it every direction does. */
  axis?: "x" | "y";
  /** Pixels before a press becomes a drag. @default 6 */
  threshold?: number;
  /**
   * Counts what the hand has covered beyond the threshold when the drag starts, for things that stay exactly under it. Without it a drag
   * starts from where the hand is at that moment.
   */
  countsWay?: boolean;
  /** Refuse a press, for example outside the start area. */
  canStart?: (event: PointerEvent) => boolean;
  /** Refuse a direction once it is known, for example up at the top of a list. The page keeps the touch. */
  canDrag?: (dx: number, dy: number) => boolean;
  /** The press became a drag. */
  onStart?: (event: PointerEvent) => void;
  /** Distance from where the drag started. */
  onMove: (delta: { x: number; y: number }, event: PointerEvent) => void;
  onEnd?: (end: DragEnd, event?: PointerEvent) => void;
  /** Pressed and released without dragging. `target` is what was pressed. */
  onTap?: (event: PointerEvent, target: Element) => void;
}

interface Press {
  id: number;
  target: Element;
  x: number;
  y: number;
  isDragging: boolean;
  /** Last points as x, y, time. */
  trail: [number, number, number][];
}

/** Speed is read from this much of the way, in ms. */
const RECENT = 90;

const speedOf = (trail: Press["trail"]): [number, number] => {
  const last = trail[trail.length - 1]!;
  const first = trail.find((point) => last[2] - point[2] < RECENT) ?? last;
  const seconds = Math.max(1, last[2] - first[2]) / 1000;
  return [(last[0] - first[0]) / seconds, (last[1] - first[1]) / seconds];
};

/** A drag that can be told what happened before it was attached. */
export interface DragGesture extends Gesture {
  /** Takes a move or the end of a press that was handed over with `press`. */
  follow(event: PointerEvent): void;
}

/** Lets a finger, a pen or the mouse pull an element, and tells the way, the end with its speed, and a plain press. */
export function attachDrag(element: HTMLElement, options: DragOptions): DragGesture {
  const { axis, threshold = 6, countsWay = false, canStart, canDrag, onStart, onMove, onEnd, onTap } = options;
  const view = element.ownerDocument.defaultView!;
  const clicks = swallowClick(element);
  watchInput(element.ownerDocument);
  let press: Press | undefined;
  let seen: PointerEvent | undefined;

  const isAlong = (dx: number, dy: number): boolean => (!axis || (axis === "x") === isSideways(dx, dy)) && canDrag?.(dx, dy) !== false;
  const release = claimTouch(element, (dx, dy) => press !== undefined && (press.isDragging || isAlong(dx, dy)));

  const listen = (isOn: boolean): void => {
    const change = isOn ? "addEventListener" : "removeEventListener";
    view[change]("pointermove", move as EventListener);
    view[change]("pointerup", up as EventListener);
    view[change]("pointercancel", up as EventListener);
  };
  const forget = (): Press | undefined => {
    const last = press;
    press = undefined;
    if (last) listen(false);
    return last;
  };
  const cancel = (event?: PointerEvent): void => {
    if (forget()?.isDragging) onEnd?.({ x: 0, y: 0, vx: 0, vy: 0, isCancelled: true }, event);
  };

  const down = (event: PointerEvent): void => {
    if (event === seen) return;
    seen = event;
    // A second finger does not count.
    // With the control key it is the right click of a Mac.
    if (event.button !== 0 || !event.isPrimary || (event.ctrlKey && event.pointerType === "mouse")) return;
    clicks.disarm();
    // The end of an earlier press never came: it was replayed after the finger had left.
    cancel();
    if (isEditable(event.target) || canStart?.(event) === false) return;
    press = {
      id: event.pointerId,
      target: event.target as Element,
      x: event.clientX,
      y: event.clientY,
      isDragging: false,
      trail: [[event.clientX, event.clientY, event.timeStamp]],
    };
    listen(true);
  };

  function move(event: PointerEvent): void {
    if (press?.id !== event.pointerId) return;
    // The mouse button went up where nobody saw it.
    if (event.pointerType === "mouse" && event.buttons === 0) return cancel(event);
    pull(press, event);
  }

  /** Brings the drag to where the pointer is, and starts it once the way is long enough. */
  function pull(press: Press, event: PointerEvent): void {
    let x = event.clientX - press.x;
    let y = event.clientY - press.y;
    if (!press.isDragging) {
      if (Math.hypot(x, y) < threshold) return;
      if (!isAlong(x, y)) return void forget();
      press.isDragging = true;
      // The way to the threshold is not part of the drag, so nothing jumps. What lies beyond it counts only on request.
      const share = countsWay ? threshold / Math.hypot(x, y) : 1;
      press.x += x * share;
      press.y += y * share;
      x = event.clientX - press.x;
      y = event.clientY - press.y;
      try {
        element.setPointerCapture(press.id);
      } catch {
        // The pointer is gone already.
      }
      element.ownerDocument.getSelection()?.removeAllRanges();
      // A pull is no press. A cdk Button waits 80 ms for the click of a finger and else presses by itself: this ends its press.
      element.dispatchEvent(new MouseEvent("dragstart"));
      onStart?.(event);
    }
    press.trail.push([event.clientX, event.clientY, event.timeStamp]);
    if (press.trail.length > 12) press.trail.shift();
    onMove({ x, y }, event);
  }

  function up(event: PointerEvent): void {
    if (press?.id !== event.pointerId) return;
    if (event.type === "pointercancel") return cancel(event);
    const last = forget()!;
    if (!last.isDragging) return onTap?.(event, last.target);
    clicks.arm();
    last.trail.push([event.clientX, event.clientY, event.timeStamp]);
    const [vx, vy] = speedOf(last.trail);
    onEnd?.({ x: event.clientX - last.x, y: event.clientY - last.y, vx, vy, isCancelled: false }, event);
  }

  /** The browser's own drag of an image or a link, and a text selection, would take the pointer away. */
  const still = (event: Event): void => {
    if (press) event.preventDefault();
  };
  element.addEventListener("pointerdown", down);
  element.addEventListener("dragstart", still);
  return {
    press: down,
    /** Goes to the place of the event, then ends the press if the event does. */
    follow(event) {
      if (press?.id !== event.pointerId) return;
      if (event.type !== "pointercancel") pull(press, event);
      if (event.type !== "pointermove") up(event);
    },
    cancel: () => cancel(),
    destroy() {
      cancel();
      release();
      clicks.destroy();
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("dragstart", still);
    },
  };
}
