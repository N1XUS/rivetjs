import { attachDrag, clamp, resist } from "../gestures/index.tsx";
import type { Gesture } from "../gestures/index.tsx";
import { pullOn } from "../gestures/pull-on.ts";
import { letGo } from "./let-go.ts";
import type { CardMotion } from "./let-go.ts";
import { ARMED, pulled, wayOf } from "./pull-way.ts";
import { isAtTop } from "./scrollers.ts";

/** The most that counts of a throw, in pixels per second. */
const FASTEST = 3500;

/**
 * Lets fingers and a mouse move the card. Two gestures share it: a drag of ours while the scroll stands at its top, and a pull that goes
 * on from a scroll of the browser when that reaches its top under the same finger.
 */
export function attachFingers(motion: CardMotion, cancelWait: () => void): Gesture {
  const { parts, place, positions, refresh, options } = motion;
  const { root, view } = parts;
  /** Where the card would be if it had followed the finger all the way. */
  let from = 0;
  /** Whether a drag has the card, so that a pull leaves it alone. */
  let isHeld = false;
  /** Ends the watch over a finger that scrolls. */
  let leave: (() => void) | undefined;

  /** Takes the card out of any other motion. */
  const catchCard = (): void => {
    place.stop();
    cancelWait();
  };

  /** Lets the card go after a drag or a pull. */
  const release = (velocity: number, isCancelled: boolean): void => {
    isHeld = false;
    refresh.disarm();
    if (isCancelled) return putBack();
    // Past the mark the card is slower than the finger.
    const share = place.offset() > ARMED && !place.isFront() ? 0.4 : 1;
    letGo(motion, clamp(-velocity, -FASTEST, FASTEST) * share);
  };

  /** Brings the card back to where it belongs, for a finger that was taken away. */
  const putBack = (): void => {
    if (place.isFront()) place.fly(positions.placeOf(positions.now()), 0);
    else if (place.offset() > 0) place.fly(0, 0);
    else letGo(motion, 0);
  };

  /** Watches a finger that scrolls: it may pull the card down once the scroll is at its top. */
  const watch = (press: PointerEvent): void => {
    leave?.();
    leave = pullOn(press, {
      scroller: view,
      canPull: (isMine) => !refresh.isBusy() && !place.isFront() && (isMine || !isHeld),
      onStart() {
        from = place.offset() > 0 ? -wayOf(place.offset()) : 0;
        catchCard();
        place.showRing(refresh.canRefresh());
        place.hold();
      },
      onMove(distance) {
        place.putCard(-pulled(distance - from));
        refresh.armAt(place.offset());
      },
      onBack() {
        refresh.arm(false);
        place.putCard(0);
        place.rest();
      },
      onEnd: (isCancelled, velocity) => release(velocity, isCancelled),
    });
  };

  const drag = attachDrag(root, {
    axis: "y",
    canStart(event) {
      const isMouse = event.pointerType === "mouse";
      if (options.isSelectable && isMouse) return false;
      if (place.isFront()) return true;
      if (refresh.isBusy()) return false;
      if (!isMouse) watch(event);
      return place.offset() > 0 || isAtTop(view, event);
    },
    canDrag: (_, dy) => place.isFront() || place.offset() > 0 || (dy > 0 && view.scrollTop < 1),
    onStart() {
      isHeld = true;
      const caughtAt = place.now();
      catchCard();
      // Caught in flight: it goes on from there.
      from = caughtAt < 0 && !place.isFront() ? -wayOf(-caughtAt) : caughtAt;
      if (!place.isFront()) place.showRing(refresh.canRefresh());
      place.hold();
    },
    onMove({ y }) {
      const next = from - y;
      if (place.isFront()) {
        const { away } = place.sizes();
        const isPastEnd = next < -away;
        return place.put(isPastEnd ? -away - resist(-next - away, 60) : next);
      }
      place.put(next < 0 ? -pulled(-next) : next);
      refresh.armAt(place.offset());
    },
    onEnd: ({ vy, isCancelled }) => release(vy, isCancelled),
  });

  const fingers: Gesture = {
    press: drag.press,
    cancel() {
      leave?.();
      drag.cancel();
    },
    destroy() {
      leave?.();
      drag.destroy();
    },
  };
  return fingers;
}
