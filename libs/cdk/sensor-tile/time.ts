import { clamp, springValue, type Pose } from "../gestures/index.tsx";

/** How the time goes back to now after a finger. */
const RETURN = { stiffness: 150, damping: 25 };

/** Something that shows the moment, such as a tile. */
export interface SensorFollower {
  /** Transforms at a share of the time. The same elements for every share. */
  pose(share: number): ReturnType<Pose>;
  /** Words and states, on every frame. `isReading` is `false` once it is now again. */
  say(share: number, isReading: boolean, isHeld: boolean): void;
}

/** The moment that is read, one for all tiles of a group. */
export interface SensorTime {
  /** The moment as a share: 0 is the oldest one shown, 1 is now. */
  readonly share: number;
  /** Somebody looks at an earlier moment, or it is on its way back to now. */
  readonly isReading: boolean;
  /** Lets something show the moment from now on. Returns how to leave again. */
  join(follower: SensorFollower): () => void;
  /** Goes to a moment at once, under a finger or a key. */
  read(share: number): void;
  /** Back to now, at the speed of the finger in shares per second. */
  release(velocity?: number): void;
  /** Stops the time where it is and forgets who followed it. */
  destroy(): void;
}

/**
 * One moment for a group of sensors: what was the bathroom like when the door stood open?
 * @param onChange somebody started to read, or it is now again.
 */
export function createSensorTime(onChange?: (isReading: boolean) => void): SensorTime {
  const followers = new Set<SensorFollower>();
  let isReading = false;
  let isHeld = false;
  const value = springValue(1, {
    precision: 0.003,
    pose: (share) => [...followers].flatMap((follower) => follower.pose(share)),
    follow: (share) => followers.forEach((follower) => follower.say(share, isReading, isHeld)),
  });

  /** It is now again: everybody says so. */
  const rest = (): void => {
    isReading = false;
    onChange?.(false);
    followers.forEach((follower) => follower.say(1, false, false));
  };

  return {
    get share() {
      return value.get();
    },
    get isReading() {
      return isReading;
    },
    join(follower) {
      followers.add(follower);
      for (const [element, styles] of follower.pose(value.get())) Object.assign(element.style, styles);
      if (isReading) follower.say(value.get(), true, isHeld);
      return () => followers.delete(follower);
    },
    read(share) {
      const isNew = !isReading;
      isReading = isHeld = true;
      // Before the first words: whoever sleeps joins now.
      if (isNew) onChange?.(true);
      value.set(clamp(share, 0, 1));
    },
    release(velocity = 0) {
      if (!isHeld) return;
      isHeld = false;
      value.to(1, { ...RETURN, velocity, onRest: rest });
    },
    destroy() {
      value.stop();
      followers.clear();
    },
  } satisfies SensorTime;
}
