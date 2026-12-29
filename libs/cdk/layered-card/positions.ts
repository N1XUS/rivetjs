import type { CardPlace } from "./card-place.ts";
import type { LayerParts } from "./parts.ts";
import { createReach } from "./reach.ts";
import type { LayeredCardOptions, LayeredCardPosition } from "./types.ts";

/** What the positions need from the rest of the card. */
interface PositionsOptions {
  /** The options of the app, for `onPositionChange`. */
  options: LayeredCardOptions;
  /** Gives the place of the card, which is made later. */
  place(): CardPlace;
  /** Ends the wait for a wheel that has stopped: something else moves the card now. */
  onGo(): void;
}

/** The three positions of a card, see `createPositions`. */
export type Positions = ReturnType<typeof createPositions>;

/** Holds which of its three positions the card has. A person asks for one and may be refused; the scroll only reports. */
export function createPositions(parts: LayerParts, { options, place, onGo }: PositionsOptions) {
  const { root, view } = parts;
  const setAway = createReach(parts);
  let position: LayeredCardPosition = "rest";

  /** Writes a position down, for the CSS and for screen readers. */
  const settle = (next: LayeredCardPosition): void => {
    if (next === position) return;
    const was = position;
    position = next;
    root.setAttribute("data-position", next);
    parts.trigger()?.setAttribute("aria-expanded", String(next === "full"));
    if (was === "back" || next === "back") setAway(next === "back");
  };

  /** Asks the app for a position a person wants. `false`: it stays. */
  const ask = (next: LayeredCardPosition): boolean => {
    if (next === position) return true;
    if (options.onPositionChange?.(next) === false) return false;
    settle(next);
    return true;
  };

  /** Where the card stands in a position. */
  const placeOf = (next: LayeredCardPosition): number => {
    if (next === "rest") return 0;
    const { full, away } = place().sizes();
    return next === "back" ? -away : full;
  };

  /** Moves the card to a position, or puts it there. */
  const go = (next: LayeredCardPosition, isInstant?: boolean, velocity?: number): void => {
    const card = place();
    onGo();
    settle(next);
    if (next === "back") {
      card.showRing(false);
      card.setFront(true);
    }
    if (!isInstant) return card.fly(placeOf(next), velocity);
    card.stop();
    card.put(placeOf(next));
    card.rest();
  };

  /** The position a scroll has reached. Between two of them it is still the last one. */
  const reached = (): LayeredCardPosition => {
    const top = view.scrollTop;
    if (top >= place().sizes().full - 1) return "full";
    return top < 1 ? "rest" : position;
  };

  return {
    /** Which of the three the card has. */
    now: (): LayeredCardPosition => position,
    ask,
    go,
    placeOf,

    /** Asks for a position and moves there, or back to the one it had. */
    askAndGo(next: LayeredCardPosition, velocity?: number): void {
      go(ask(next) ? next : position, false, velocity);
    },

    /** Reports the place of the scroll: that is a fact, nobody is asked. */
    arrive(): void {
      if (place().isFront() || place().isMoving()) return;
      const next = reached();
      if (next === position) return;
      // First here, then outside: the app may answer with `go(next)`, which must not start a flight into the scroll.
      settle(next);
      options.onPositionChange?.(next);
    },
  };
}
