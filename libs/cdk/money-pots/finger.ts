import { attachDrag, attachHold, isSideways, springValue } from "../gestures/index.tsx";
import type { Gesture } from "../gestures/index.tsx";
import type { Place } from "./fall.ts";
import { ABOVE } from "./hand.ts";
import type { Hand } from "./hand.ts";
import type { Pot, Scene } from "./scene.ts";
import type { Shelf } from "./shelf.ts";

/** A finger that rests this long takes a drop, in milliseconds. */
const REST = 200;

/** What a finger needs from the pots. */
interface FingerNeeds {
  /** The element of all pots. Places count from its corner. */
  root: HTMLElement;
  /** All pots and where they stand. */
  shelf: Shelf;
  /** What takes the drop and lets it fall. */
  hand: Hand;
  /** What goes on right now. */
  scene: Scene;
}

/**
 * Lets a finger or a mouse pull a drop out of one pot. Sideways or after a short rest it takes the drop; a quick movement up or down
 * belongs to the page.
 */
export function attachFinger(
  element: HTMLElement,
  pot: Pot,
  { root, shelf, hand, scene }: FingerNeeds,
): Gesture[] {
  const { drop } = hand;
  let isMine = false;
  let isTouch = false;
  let finger: Place = { x: 0, y: 0 };
  /** From the finger to the drop when it was taken; it catches up. */
  let lag: Place = { x: 0, y: 0 };
  /** The corner of the root in the window. */
  let corner = { left: 0, top: 0 };

  /** Puts the drop between where it was taken (1) and the finger (0), and marks the pot below it. */
  const place = (share: number): void => {
    if (!scene.held || scene.fall) return;
    const above = isTouch ? ABOVE : 0;
    const x = finger.x + lag.x * share;
    const y = finger.y - above * (1 - share) + lag.y * share;
    drop.place(x, y);
    const below = shelf.under(x, y) ?? pot;
    const over = below === pot ? undefined : below;
    if (over === shelf.marked) return;
    shelf.mark(over);
    drop.tint(below);
  };
  const near = springValue(0, { draw: place, precision: 0.004 });

  /** Remembers where the finger is. */
  const point = (event: PointerEvent): void => {
    finger = { x: event.clientX - corner.left, y: event.clientY - corner.top };
  };

  /** Takes a drop out of the pot under the finger. */
  const begin = (event: PointerEvent): void => {
    isMine = false;
    if (shelf.isOff(pot)) return;
    hand.clear();
    corner = root.getBoundingClientRect();
    point(event);
    if (!hand.lift(pot, { at: event.clientX - pot.tank.getBoundingClientRect().left })) return;
    isMine = true;
    lag = { x: drop.x - finger.x, y: drop.y - finger.y };
    near.set(1);
    near.to(0, { velocity: 0, stiffness: 340, damping: 34 });
  };

  /** Lets the drop follow the finger. While it still catches up, the spring does that. */
  const follow = (event: PointerEvent): void => {
    if (!isMine) return;
    point(event);
    if (!near.isMoving) near.set(0);
  };

  /** Lets the drop fall into the pot below it, or back into its own. */
  const end = (isCancelled: boolean): void => {
    if (!isMine) return;
    isMine = false;
    near.stop();
    // Escape may have sent it home already.
    if (!scene.held || scene.fall) return;
    const below = isCancelled ? undefined : shelf.under(drop.x, drop.y);
    hand.letFall(below ?? scene.held.pot, below && drop.x);
  };

  return [
    attachDrag(element, {
      canStart(event) {
        isTouch = event.pointerType === "touch";
        return !shelf.isOff(pot);
      },
      canDrag: (dx, dy) => !isMine && (!isTouch || isSideways(dx, dy)),
      onStart: begin,
      onMove: (_, event) => follow(event),
      onEnd: ({ isCancelled }) => end(isCancelled),
    }),
    attachHold(element, {
      delay: REST,
      slack: 6,
      // A mouse has nothing to scroll.
      canStart: (event) => event.pointerType !== "mouse" && !shelf.isOff(pot),
      onHold: begin,
      onMove: follow,
      onEnd: (_, { isCancelled }) => end(isCancelled),
    }),
  ];
}
