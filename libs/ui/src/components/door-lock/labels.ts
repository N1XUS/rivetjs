/** The words of the lock, to replace with those of your language. */
export interface DoorLockLabels {
  /** Says that the door is locked. */
  locked: string;
  /** Says that the door is open. */
  unlocked: string;
  /** Says that the lock was asked to open. */
  unlocking: string;
  /** Says that the lock was asked to close. */
  locking: string;
  /** Under "Locked": what to do to open the door. */
  hold: string;
  /** After one press of a key: the next one unlocks. */
  confirm: string;
  /** Under "Unlocking" and "Locking", until the lock has answered. */
  waiting: string;
  /** Under "Unlocked": what to do to lock the door. */
  tap: string;
  /** Under "Unlocked" while the time of `relockAfter` runs. */
  relock: (seconds: number) => string;
  /** Says that the lock did not answer the last change. */
  unanswered: string;
  /** Under "No answer", when the door is still locked. */
  stillLocked: string;
  /** Under "No answer", when the door is still open. */
  stillUnlocked: string;
  /** Under the state of a disabled lock, such as "No key for this door". By default nothing. */
  disabled: string;
  /** On the button that asks the lock once more. */
  retry: string;
}

export const DEFAULT_LABELS: DoorLockLabels = {
  locked: "Locked",
  unlocked: "Unlocked",
  unlocking: "Unlocking",
  locking: "Locking",
  hold: "Hold to unlock",
  confirm: "Press again to unlock",
  waiting: "Waiting for the lock",
  tap: "Tap to lock",
  relock: (seconds) => `Locks itself in ${seconds} s. Tap to lock now`,
  unanswered: "No answer",
  stillLocked: "The door is still locked",
  stillUnlocked: "The door is still unlocked",
  disabled: "",
  retry: "Try again",
};
