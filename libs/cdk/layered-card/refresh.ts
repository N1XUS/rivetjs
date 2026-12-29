import { tick } from "../gestures/index.tsx";
import { SOFT } from "./card-place.ts";
import type { CardPlace } from "./card-place.ts";
import type { LayerParts } from "./parts.ts";
import type { Positions } from "./positions.ts";
import { ARMED, HELD } from "./pull-way.ts";
import type { LayeredCardOptions } from "./types.ts";

/** Loading after a pull, see `createRefresh`. */
export type Refresh = ReturnType<typeof createRefresh>;

/** Runs `onRefresh` once the card was pulled past the mark, and keeps the ring in sight meanwhile. */
export function createRefresh(
  { root, view }: LayerParts,
  place: CardPlace,
  positions: Positions,
  options: LayeredCardOptions,
) {
  let isBusy = root.hasAttribute("data-refreshing");
  /** Whether letting go now would load. */
  let isArmed = false;
  let isOver = false;

  /** Marks that letting go loads, with a tick in the hand. */
  const arm = (isOn: boolean): void => {
    if (isOn === isArmed) return;
    isArmed = isOn;
    root.toggleAttribute("data-armed", isOn);
    if (!options.isSilent) tick(isOn ? 14 : 6);
  };

  /** Shows that it loads, or that it is done. */
  const setBusy = (isOn: boolean, velocity?: number): void => {
    if (isOn === isBusy) return;
    isBusy = isOn;
    root.toggleAttribute("data-refreshing", isOn);
    // Only a card that is low waits under the ring. Someone who reads, or has the layer in front, is not moved.
    const isLow = !place.isFront() && positions.now() === "rest" && view.scrollTop < 1;
    if (isOn && isLow) {
      place.showRing(true);
      place.fly(-HELD, velocity, SOFT);
    }
    if (!isOn && place.offset() > 0 && !place.isFront()) place.fly(0);
    options.onRefreshingChange?.(isOn);
  };

  return {
    arm,
    setBusy,
    /** Tells whether it loads right now. */
    isBusy: (): boolean => isBusy,
    /** Tells whether a pull can load at all. */
    canRefresh: (): boolean => options.onRefresh !== undefined,

    /** Arms from the place of the card. It has to go back a little further to disarm, so that it does not flicker. */
    armAt(offset: number): void {
      if (options.onRefresh) arm(offset >= (isArmed ? ARMED - 10 : ARMED));
    },

    /** Takes the mark away without a tick. Returns whether it was armed. */
    disarm(): boolean {
      const was = isArmed;
      isArmed = false;
      root.removeAttribute("data-armed");
      return was;
    },

    /** Loads, unless it does already. `velocity` is that of the card, for its way to the ring. */
    start(velocity?: number): void {
      if (isBusy || isOver || place.isFront() || !options.onRefresh) return;
      setBusy(true, velocity);
      /** Hides the ring, unless the app keeps it. */
      const finish = (): void => {
        if (!isOver && !options.isRefreshing) setBusy(false);
      };
      let result: unknown;
      try {
        result = options.onRefresh();
      } catch (error) {
        finish();
        throw error;
      }
      // A failure stays with the app: `finally` passes it on.
      void Promise.resolve(result).finally(finish);
    },

    /** Ignores a loading that ends after the card is gone. */
    destroy(): void {
      isOver = true;
    },
  };
}
