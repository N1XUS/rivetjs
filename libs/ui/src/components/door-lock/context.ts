import type { DoorLockController, DoorLockFace } from "@rivetjs/cdk/door-lock";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { DoorLockLabels } from "./labels.ts";

/**
 * What a component of yours inside `DoorLock` can read and do. There is no `unlock` on purpose: a door opens only when its button is
 * held.
 */
export interface DoorLockState {
  /** How the door is, or what the lock was asked for. */
  face: () => DoorLockFace;
  /** Whether the door is really locked, whatever was asked. */
  isLocked: () => boolean;
  /** Whether a key was pressed once, so that the next press unlocks. */
  isConfirming: () => boolean;
  /** Seconds until the door is locked again, 0 when no time runs. */
  seconds: () => number;
  /** What was asked and is not true yet: `true` to lock, `false` to unlock. */
  asked: () => boolean | undefined;
  /** Whether the lock did not answer the last change. */
  isUnanswered: () => boolean;
  /** The first line of words: "Locked", "Unlocking", "No answer". */
  status: () => string;
  /** The line under it, such as "Hold to unlock". */
  hint: () => string;
  /** Locks an open door, as a tap does. */
  lock: () => void;
  /** Asks again after no answer, by calling `onRetry`. */
  retry: () => void;
}

/** What the root shares with its parts, more than an app gets. */
export interface DoorLockContextValue {
  /** The lock and what can be done with it, open to apps. */
  door: DoorLockState;
  /** All words, those of the app in place of ours. */
  labels: () => DoorLockLabels;
  /** Whether people are kept from pressing anything. */
  isDisabled: () => boolean;
  /** Whether the app can ask once more, so that a button makes sense. */
  canRetry: () => boolean;
  /** Names the button after the door and what a press does next. */
  buttonName: () => string;
  /** What a screen reader hears when the lock changes. */
  announcement: () => string;
  /** The ref that tells the root which button the lock is on. */
  buttonRef: unknown;
  /** The behaviour of the button, attached when somebody touches it first. */
  controller: () => DoorLockController | undefined;
  /** Whether the app wrote the parts: then the root speaks to screen readers, not the text. */
  isOwnLayout: () => boolean;
}

export const DoorLockContext = createContext<DoorLockContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useLockContext = (part: string): DoorLockContextValue => {
  const context = useContext(DoorLockContext);
  if (!context) throw new Error(`${part} outside DoorLock`);
  return context;
};

/** The lock and what can be done with it, for a component of yours inside `DoorLock`. */
export const useDoorLock = (): DoorLockState => useLockContext("useDoorLock").door;
