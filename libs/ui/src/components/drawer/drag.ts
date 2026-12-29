// Ported from HeroUI v3.2.6 packages/react/src/components/drawer/drawer.utils.ts + `useDrawerDrag` of drawer.tsx (Apache-2.0,
// © 2025 NextUI Inc.; modified). The way back after a short drag runs on `@rivetjs/cdk/motion` (embla-carousel 8.6.0 physics, MIT,
// © David Jerleke).
import { DragRelease, Motion1D, VelocityTracker } from "@rivetjs/cdk/motion";

/** The side of the window that the drawer comes from. */
export type DrawerPlacement = "top" | "bottom" | "left" | "right";

/** Pixels a finger travels before the drawer follows it. */
export const DRAG_THRESHOLD = 8;
/** The part of the drawer that has to be pushed out to close it. */
export const DISMISS_FRACTION = 0.3;
/** Pixels per millisecond that close the drawer however far it was pushed. */
export const VELOCITY_THRESHOLD = 0.5;
const BASE_FRICTION = 0.68;
/** Where a finger does something else: controls, and the body, which scrolls. */
const NO_DRAG = "input, textarea, button, [role='button'], select, a, [data-slot='drawer-body']";

/** What the drag has to know about its drawer. */
export interface DrawerDragOptions {
  /** The side the drawer comes from, the only way it can be pushed. */
  placement: DrawerPlacement | undefined;
  /** Closes the drawer after it was pushed out far or fast enough. */
  close: () => void;
}

/** One finger or mouse button on the drawer, from the press to the release. */
interface Press {
  /** The pointer that made it; another finger changes nothing. */
  pointerId: number;
  /** Where along the axis it went down. */
  start: number;
  /** Whether it is a mouse, which throws with less force. */
  isMouse: boolean;
  /** Whether it has travelled far enough for the drawer to follow. */
  isDragging: boolean;
  /** How far out the drawer was when it began to follow, on its way back from an earlier push. */
  from: number;
  /** How far the drawer is asked to be pushed, 0 towards the open side. */
  offset: number;
  /** Pixels per millisecond between the last two moves. */
  speed: number;
  /** Where along the axis the last move was. */
  lastPlace: number;
  /** When the last move was, in milliseconds. */
  lastTime: number;
}

/** Says whether a press belongs to this drawer, and not to another one inside it. */
export const isDrawerDragTargetOwnedBy = (target: HTMLElement, dialog: HTMLElement): boolean =>
  target.closest('[data-slot="drawer-dialog"]') === dialog;

/** Lets a finger push the drawer back out over its side. Gives back what takes the drag away again. */
export function drawerDrag(dialog: HTMLElement, options: DrawerDragOptions): () => void {
  const { placement, close } = options;
  const isVertical = placement === "top" || placement === "bottom";
  const tracker = VelocityTracker();
  const release = DragRelease(false, BASE_FRICTION);
  let press: Press | undefined;

  /** Puts the drawer `offset` pixels away from its open place. */
  const place = (offset: number): void => {
    dialog.style.transform = offset ? `translate${isVertical ? "Y" : "X"}(${offset}px)` : "";
  };
  const motion = Motion1D({
    value: 0,
    friction: BASE_FRICTION,
    render: place,
    onSettle: () => leaveToStyles(dialog),
  });

  /** Where the finger is along the axis of the drawer. */
  const placeOf = (event: PointerEvent): number => (isVertical ? event.clientY : event.clientX);

  /** Remembers where a finger went down, if it may drag from there. */
  const onDown = (event: PointerEvent): void => {
    if (press?.isDragging || event.button !== 0 || !canDragFrom(event.target as HTMLElement, dialog)) return;
    press = pressAt(event, placeOf(event));
  };

  /** Takes the drawer along from the first move that went far enough. */
  const startDrag = (at: Press, event: PointerEvent): void => {
    at.isDragging = true;
    at.from = Math.round(motion.get());
    dialog.style.transition = "none";
    capture(dialog, event.pointerId);
    tracker.pointerDown(at.start, event.timeStamp);
    motion.hold(true);
  };

  /** Moves the drawer with the finger, once it went far enough. */
  const onMove = (event: PointerEvent): void => {
    if (press?.pointerId !== event.pointerId) return;
    const at = placeOf(event);
    const travelled = at - press.start;
    if (!press.isDragging) {
      if (Math.abs(travelled) < DRAG_THRESHOLD) return;
      startDrag(press, event);
    }
    press.offset = towardsSide(placement, press.from + travelled);
    tracker.pointerMove(at, event.timeStamp);
    measureSpeed(press, at);
    motion.drag(press.offset - motion.target.get());
  };

  /** Says whether the drawer was pushed far enough, or thrown fast enough, to close. */
  const isPushedOut = ({ offset, speed }: Press): boolean => {
    const size = isVertical ? dialog.offsetHeight : dialog.offsetWidth;
    return (
      Math.abs(offset) > size * DISMISS_FRACTION ||
      Math.abs(towardsSide(placement, speed)) > VELOCITY_THRESHOLD
    );
  };

  /** Brings the drawer back to its open place, as fast as the finger let go of it. */
  const goBack = ({ isMouse }: Press, event: PointerEvent): void => {
    if (prefersStill(dialog)) return motion.to(0, true);
    const force = tracker.pointerUp(event.timeStamp) * release.forceBoost(isMouse);
    const { duration, friction } = release.settle(force, -motion.get());
    motion.scrollBody.useDuration(duration).useFriction(friction);
    motion.target.set(0);
    motion.animation.start();
  };

  /** Ends the press. One that the system took away (`pointercancel`, a lost capture) never closes the drawer. */
  const onUp = (event: PointerEvent): void => {
    if (press?.pointerId !== event.pointerId || isHandedOver(event, dialog)) return;
    const last = press;
    press = undefined;
    if (!last.isDragging) return;
    letGo(dialog, event.pointerId);
    const isClosing = event.type === "pointerup" && isPushedOut(last);
    motion.hold(false);
    if (!isClosing) return goBack(last, event);
    // The way out goes on from here: the exit animation adds to this transform.
    motion.stop();
    place(last.offset);
    close();
  };

  const listeners = [
    ["pointerdown", onDown],
    ["pointermove", onMove],
    ["pointerup", onUp],
    ["pointercancel", onUp],
    ["lostpointercapture", onUp],
  ] as const;
  for (const [type, listener] of listeners) dialog.addEventListener(type, listener);
  return () => {
    motion.stop();
    for (const [type, listener] of listeners) dialog.removeEventListener(type, listener);
  };
}

/** Leaves the drawer to its styles again, once it stands still. */
const leaveToStyles = (dialog: HTMLElement): void => {
  dialog.style.transform = "";
  dialog.style.transition = "";
};

/** Says whether a press on `target` may move the drawer. */
const canDragFrom = (target: HTMLElement, dialog: HTMLElement): boolean =>
  isDrawerDragTargetOwnedBy(target, dialog) && !target.closest(NO_DRAG);

/** Says whether the pressed element lost a finger only because the drawer captured it: the drag goes on. */
const isHandedOver = (event: PointerEvent, dialog: HTMLElement): boolean =>
  event.type === "lostpointercapture" && event.target !== dialog;

/** A press at `start` that has not moved yet. */
const pressAt = ({ pointerId, pointerType }: PointerEvent, start: number): Press => ({
  pointerId,
  start,
  isMouse: pointerType === "mouse",
  isDragging: false,
  from: 0,
  offset: 0,
  speed: 0,
  lastPlace: start,
  lastTime: Date.now(),
});

/** Leaves only the way out of a distance or speed: a drawer is never pulled further into the window. */
const towardsSide = (placement: DrawerPlacement | undefined, amount: number): number => {
  if (placement === "bottom" || placement === "right") return Math.max(0, amount);
  if (placement === "top" || placement === "left") return Math.min(0, amount);
  return amount;
};

/** Notes how fast the finger is. Two moves in the same millisecond count as one. */
const measureSpeed = (press: Press, at: number): void => {
  const now = Date.now();
  const passed = now - press.lastTime;
  if (passed <= 0) return;
  press.speed = (at - press.lastPlace) / passed;
  press.lastTime = now;
  press.lastPlace = at;
};

/** Says whether the person asked for less motion. */
const prefersStill = (dialog: HTMLElement): boolean =>
  !!dialog.ownerDocument.defaultView!.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Sends all moves of this pointer to the drawer, also from outside of it. */
const capture = (dialog: HTMLElement, pointerId: number): void => {
  try {
    dialog.setPointerCapture(pointerId);
  } catch {
    // A pointer made by a script cannot be captured.
  }
};

/** Gives the pointer back to the page. */
const letGo = (dialog: HTMLElement, pointerId: number): void => {
  try {
    dialog.releasePointerCapture(pointerId);
  } catch {
    // The browser may have taken it already.
  }
};
