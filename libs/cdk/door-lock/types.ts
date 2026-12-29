import type { Gesture } from "../gestures/index.tsx";

/** How the lock stands. `unlocking` and `locking`: it was asked and has not answered yet. */
export type DoorLockFace = "locked" | "unlocking" | "locking" | "unlocked";

/** What an app passes to `attachDoorLock` to hear about holds and taps. */
export interface DoorLockOptions {
  /** How the lock stands when it is attached. */
  face: DoorLockFace;
  /** How long to hold, in milliseconds. A finger reads it once, at attach. @default 700 */
  duration?: number;
  /** Keeps people from unlocking and locking. `show` still works. */
  isDisabled?: boolean;
  /** Turns off the haptic ticks for holding and answers. */
  isSilent?: boolean;
  /** Called when the button was held long enough. */
  onUnlock: () => void;
  /** Called when an open door is tapped, to lock it. */
  onLock: () => void;
  /**
   * A key or a screen reader pressed once: a second press within four seconds unlocks. `false` when the time is over. Holding the key
   * works too.
   */
  onConfirm?: (isWaiting: boolean) => void;
}

/** Drives an attached lock from the events of its button. */
export interface DoorLockController extends Gesture {
  /**
   * Shows how the lock stands now. With `opensFor` the ring runs down in this many milliseconds while the door is unlocked.
   */
  show(face: DoorLockFace, opensFor?: number): void;
  /** Takes the `keydown` and `keyup` events of the button. */
  key(event: KeyboardEvent): void;
  /** Takes the `click` events of the button, which lock an open door. */
  click(event: MouseEvent): void;
}
