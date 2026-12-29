import type { PressEvent } from "@rivetjs/cdk/interactions/press";
import { createContext, getOwner, onCleanup } from "@rivetjs/reactivity";

/** What a part does at each step of a press. The root calls its layers one after the other. */
export interface PressLayer {
  /** The finger, the mouse button or the key goes down. */
  start?(event: PressEvent): void;
  /** The press is over, also when it ended outside of the root. */
  end?(event: PressEvent): void;
  /** A whole press, which ended where it began. */
  press?(event: PressEvent): void;
}

/** The layers of the root around a part, `null` for a part that stands without a root. */
export const PressableFeedbackContext = createContext<PressLayer[] | null>(null);

/** Runs `stop` when the part leaves the page. Without an owner nobody could call it, so nothing happens. */
export function whenGone(stop: () => void): void {
  if (getOwner()) onCleanup(stop);
}
