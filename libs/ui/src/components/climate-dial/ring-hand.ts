import { attachRadialDial } from "@rivetjs/cdk/radial-dial";
import { untrack } from "@rivetjs/reactivity";

import type { Rest } from "./rest.ts";

/** A finger that moved less than this only tapped, in pixels. */
const TAP = 6;

/** Hears the hand on the ring before the dial does. */
export interface RingHand {
  /** Whether a mouse is over the ring or a finger is on it. */
  isThere: () => boolean;
  /** A finger came down: the dial has to be seen. */
  down: (event: PointerEvent) => void;
  /** A finger went up. Without an event it was taken away by the browser. */
  up: (event?: PointerEvent) => void;
  /** A mouse came over the ring. Fingers are heard by `down`. */
  over: (event: PointerEvent) => void;
  /** The pointer has left the ring. */
  out: () => void;
}

/** Wakes the thermostat under a hand. The first tap only brings the dial back. */
export function createRingHand(root: () => HTMLElement | undefined, rest: Rest): RingHand {
  let isOver = false;
  let isDown = false;
  /** Where a finger came down on a dial at rest. */
  let first: Pick<PointerEvent, "clientX" | "clientY"> | undefined;

  /** Takes a tap away from the dial before that hears of it. */
  const cancelTap = (event: PointerEvent): void => {
    const dial = untrack(root)?.querySelector<HTMLElement>("[data-radial-dial][data-held]");
    const isTap = !!first && Math.hypot(event.clientX - first.clientX, event.clientY - first.clientY) < TAP;
    // A dial that is held has its controller already, and that one comes back here.
    if (dial && isTap) attachRadialDial(dial, undefined as never).cancel();
  };

  return {
    isThere: () => isOver || isDown,
    down(event) {
      isDown = true;
      first = untrack(rest.isResting) ? { clientX: event.clientX, clientY: event.clientY } : undefined;
      rest.wake();
    },
    up(event) {
      isDown = false;
      rest.settle();
      if (event) cancelTap(event);
    },
    over(event) {
      if (event.pointerType !== "mouse") return;
      isOver = true;
      rest.wake();
    },
    out() {
      isOver = false;
      rest.settle();
    },
  } satisfies RingHand;
}
