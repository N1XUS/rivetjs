import { MOMENTUM } from "./card-place.ts";
import type { CardPlace } from "./card-place.ts";
import type { LayerParts } from "./parts.ts";
import type { Positions } from "./positions.ts";
import { ARMED } from "./pull-way.ts";
import type { Refresh } from "./refresh.ts";
import type { LayeredCardOptions, LayeredCardPosition } from "./types.ts";

/** Momentum goes on for this share of the speed per second. */
const GLIDE = 0.325;
/** Pixels per second that count as a throw. */
const FAST = 250;
/** This close to the resting place the card goes there, in pixels. */
const NEAR = 20;

/** The parts of the card that decide together where it goes. */
export interface CardMotion {
  /** The elements and their sizes. */
  parts: LayerParts;
  /** Where the card is and how it moves. */
  place: CardPlace;
  /** Which of the three positions it has. */
  positions: Positions;
  /** Loading that follows a pull. */
  refresh: Refresh;
  /** What the app has asked for. */
  options: LayeredCardOptions;
}

/** Decides where a card goes that was let go at `velocity`, in pixels per second, up is positive. */
export function letGo(motion: CardMotion, velocity: number): void {
  const { parts, place, positions, refresh, options } = motion;
  if (place.isFront()) return positions.askAndGo(nextFromBehind(motion, velocity), velocity);
  const { view } = parts;
  const { full } = place.sizes();
  const from = place.now();
  const to = from + velocity * GLIDE;
  if (place.offset() >= ARMED && velocity < 300 && refresh.canRefresh()) return refresh.start(velocity);
  if (options.isSettling && to < full) {
    const enough = full * (velocity > 0 ? 0.25 : 0.75);
    return positions.askAndGo(to > enough ? "full" : "rest", velocity);
  }
  const staysLow = to <= NEAR || (from < 0 && velocity < FAST);
  if (staysLow) return place.fly(0, velocity);
  place.fly(Math.min(to, view.scrollHeight - view.clientHeight), velocity, MOMENTUM);
}

/** Where a card goes that was away: back again, to its rest, or with a strong throw all the way up. */
function nextFromBehind({ place }: CardMotion, velocity: number): LayeredCardPosition {
  const { full, away } = place.sizes();
  const from = place.now();
  if (velocity <= FAST) return from <= -away * 0.7 ? "back" : "rest";
  return from + velocity * GLIDE > full * 0.6 ? "full" : "rest";
}
