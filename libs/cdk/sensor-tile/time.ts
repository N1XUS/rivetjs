// The moment a group of sensors is read at. One value for all of them: what was the bathroom like when the door stood open?
import { clamp, springValue, type Pose } from "../gestures/index.tsx";

/** Something that shows the moment. */
export interface SensorFollower {
  /** Transforms at a share of the time. The same elements for every share. */
  pose(share: number): ReturnType<Pose>;
  /** Words and states, on every frame. `isReading` is `false` once it is now again. */
  say(share: number, isReading: boolean, isHeld: boolean): void;
}

export interface SensorTime {
  /** 0 is the oldest moment shown, 1 is now. */
  readonly share: number;
  /** Somebody looks at an earlier moment, or it is on its way back to now. */
  readonly isReading: boolean;
  join(follower: SensorFollower): () => void;
  /** Goes there at once. */
  read(share: number): void;
  /** Back to now, at the speed of the finger in shares per second. */
  release(velocity?: number): void;
  destroy(): void;
}

/** @param onChange somebody started to read, or it is now again. */
export function createSensorTime(onChange?: (isReading: boolean) => void): SensorTime {
  const followers = new Set<SensorFollower>();
  let isReading = false;
  let isHeld = false;
  const value = springValue(1, {
    precision: 0.003,
    pose: (share) => [...followers].flatMap((follower) => follower.pose(share)),
    follow: (share) => followers.forEach((follower) => follower.say(share, isReading, isHeld)),
  });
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
      value.to(1, {
        stiffness: 150,
        damping: 25,
        velocity,
        onRest() {
          isReading = false;
          onChange?.(false);
          followers.forEach((follower) => follower.say(1, false, false));
        },
      });
    },
    destroy() {
      value.stop();
      followers.clear();
    },
  };
}
