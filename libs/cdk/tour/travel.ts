import { clamp, springValue } from "../gestures/index.tsx";

/** How a spring pulls and brakes. */
export interface Pace {
  /** How hard it pulls towards the end of the way. */
  stiffness: number;
  /** How much it brakes, so that nothing swings. */
  damping: number;
}

/** What travels, and how one of its places turns into styles. */
interface TravelOptions<Place> {
  /** The element that is moved over the page. */
  element: HTMLElement;
  /** The spring of every way it goes. */
  pace: Pace;
  /** Size and place are one thing and have to be seen at the same moment. */
  isTogether?: boolean;
  /** The place at a share of the way, 0 to 1. */
  between: (from: Place, to: Place, share: number) => Place;
  /** How far it is from one place to another, sideways and down. */
  distance: (from: Place, to: Place) => readonly [number, number];
  /** The styles that put the element at a place. */
  stylesAt: (place: Place) => Record<string, string>;
}

/** Something that goes from place to place on a spring, and can be sent on while it is on its way. */
export interface Travel<Place> {
  /** Says where the first way begins, without drawing it. */
  startAt(place: Place): void;
  /** Puts the element somewhere at once. */
  jumpTo(place: Place): void;
  /** Sends the element on from where it is seen now. */
  flyTo(place: Place): void;
  /** Tells whether it is still on its way. */
  isOnTheWay(): boolean;
  /** Leaves the element where it is now. */
  stop(): void;
}

/** Lets one element travel. Call `startAt` before the first way. */
export function createTravel<Place>(options: TravelOptions<Place>): Travel<Place> {
  const { element, pace, isTogether, between, distance, stylesAt } = options;
  let from: Place;
  let to: Place;
  const share = springValue(1, {
    precision: 0.005,
    isTogether,
    pose: (at) => [[element, stylesAt(between(from, to, at))]],
  });

  const travel: Travel<Place> = {
    startAt(place) {
      from = to = place;
    },
    jumpTo(place) {
      share.stop();
      from = to = place;
      share.set(1);
    },
    flyTo(place) {
      const now = between(from, to, share.get());
      const velocity = carriedSpeed(share.velocity(), distance(from, to), distance(now, place));
      share.stop();
      from = now;
      to = place;
      share.set(0);
      share.to(1, { ...pace, velocity });
    },
    isOnTheWay: () => share.get() !== 1,
    stop: () => share.stop(),
  };
  return travel;
}

/** Works out the speed to begin with: kept where the new way goes on in the direction of the old one. */
function carriedSpeed(
  speed: number,
  [oldX, oldY]: readonly [number, number],
  [x, y]: readonly [number, number],
): number {
  const length = x * x + y * y;
  return length > 1 ? clamp((speed * (oldX * x + oldY * y)) / length, -20, 20) : 0;
}

/** The number at a share of the way from one to another. */
export const mix = (from: number, to: number, share: number): number => from + (to - from) * share;
