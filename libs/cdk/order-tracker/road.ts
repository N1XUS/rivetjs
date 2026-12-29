import { clamp, directionOf, springValue } from "../gestures/index.tsx";
import type { OrderParts } from "./parts.ts";
import type { OrderView } from "./types.ts";

/** The parcel rides: loose, with weight. */
const RIDE = { stiffness: 70, damping: 15 };
/** So close to a stop the parcel counts as there, in parts of the road. */
const THERE = 0.02;

/** What one ride is drawn with, looked up once before it begins and not for every frame of it. */
interface Ride {
  /** Where the parcel is going: its place at rest, 0 to 1. */
  goal: number;
  /** The parcel, moved by the pixels that are missing to its goal. */
  tile: HTMLElement | null;
  /** The way behind it, as long as the whole road and scaled. */
  line: HTMLElement | null;
  /** How long the road is, in pixels. */
  length: number;
  /** -1 where the road runs from right to left, else 1. */
  side: number;
}

/** Lets the parcel ride from stop to stop. A stop is reached when the parcel is there, not when the news came. */
export function createRoad(parts: OrderParts, first: OrderView, onReach?: (reached: number) => void) {
  let view = first;
  let come = first.reached;
  /** The page may have drawn new stops since the ride began: they are marked with its first frame. */
  let mustMark = false;
  let ride: Ride = { goal: placeOf(first), tile: null, line: null, length: 0, side: 1 };

  const place = springValue(ride.goal, {
    precision: 0.003,
    pose(at) {
      const { goal, tile, line, length, side } = ride;
      const missing = (at - goal) * length * side;
      const styles: [HTMLElement, Record<string, string>][] = [];
      if (tile) styles.push([tile, { transform: `translate3d(${missing.toFixed(2)}px, 0, 0)` }]);
      if (line) styles.push([line, { transform: `scaleX(${clamp(at, 0, 1).toFixed(4)})` }]);
      return styles;
    },
    follow() {
      if (mustMark || reachedNow() !== come) markStops();
    },
  });

  /** Finds the last stop the parcel has passed on its way, never further than the news. */
  const reachedNow = (): number => {
    const at = place.get();
    const last = view.labels.length - 1;
    let reached = view.reached;
    while (reached > 0 && reached / last > at + THERE) reached--;
    return reached;
  };

  /** Turns the stops on that the parcel has passed, and tells the app about another one. */
  const markStops = (): void => {
    mustMark = false;
    const reached = reachedNow();
    parts.all("stop").forEach((stop, i) => stop.toggleAttribute("data-reached", i <= reached));
    if (reached === come) return;
    come = reached;
    onReach?.(reached);
  };

  /** Hands the places of parcel and line back to the variable on the road. */
  const clearStyles = (): void => {
    parts.get("tile")?.style.removeProperty("transform");
    parts.get("line")?.style.removeProperty("transform");
  };

  return {
    /** Whether the parcel is on its way right now. */
    get isMoving(): boolean {
      return place.isMoving;
    },

    /** Rides to the stop of a view, from wherever the parcel is, as fast as it was. */
    rideTo(next: OrderView): void {
      view = next;
      const goal = placeOf(next);
      const road = parts.get("road");
      if (!road || (goal === ride.goal && !place.isMoving)) return markStops();
      const [tile, line] = [parts.get("tile"), parts.get("line")];
      const [length, side] = [line?.offsetWidth ?? 0, directionOf(road)];
      const [now, velocity] = [place.get(), place.velocity()];
      place.stop();
      ride = { goal, tile, line, length, side };
      road.style.setProperty("--order-place", String(+goal.toFixed(4)));
      place.set(now);
      markStops();
      mustMark = true;
      place.to(goal, { ...RIDE, velocity, onRest: clearStyles });
    },

    /** Stops the ride. The parcel stands at its goal. */
    destroy(): void {
      place.stop();
      clearStyles();
    },
  };
}

/** Finds the place of a parcel on the road: 0 at the first stop, 1 at the last. */
const placeOf = ({ labels, reached }: OrderView): number =>
  Math.max(0, reached) / Math.max(1, labels.length - 1);
