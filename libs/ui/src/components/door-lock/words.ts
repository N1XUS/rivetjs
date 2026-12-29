import type { DoorLockState } from "./context.ts";
import type { DoorLockLabels } from "./labels.ts";

/** What the words of a lock are made of. */
interface WordSources extends Pick<DoorLockState, "face" | "isConfirming" | "isUnanswered" | "seconds"> {
  /** Name of the door, which only screen readers hear. */
  label: () => string;
  /** All words, those of the app in place of ours. */
  labels: () => DoorLockLabels;
  /** Whether people are kept from pressing anything. */
  isDisabled: () => boolean;
}

/** Puts the state of a lock into words, for the eye and for screen readers. */
export function createLockWords(sources: WordSources) {
  const { face, isConfirming, isDisabled, isUnanswered, label, labels, seconds } = sources;

  /** How the door is, in one or two words. */
  const status = (): string => (isUnanswered() ? labels().unanswered : labels()[face()]);

  /** What can be done now, or how the door is after no answer. */
  const hint = (): string => {
    const words = labels();
    const now = face();
    if (now === "locking" || now === "unlocking") return words.waiting;
    if (isUnanswered() && !isConfirming()) return now === "locked" ? words.stillLocked : words.stillUnlocked;
    if (isDisabled()) return words.disabled;
    if (now === "locked") return isConfirming() ? words.confirm : words.hold;
    return seconds() ? words.relock(seconds()) : words.tap;
  };

  /** What the next press of the button does. */
  const nextPress = (): string => {
    if (isDisabled()) return status();
    if (face() === "unlocked") return labels().tap;
    return isConfirming() ? labels().confirm : labels().hold;
  };

  /** How the door is and what the next press does, without the seconds. */
  const announcement = (): string => {
    const now = `${label()}: ${status()}`;
    if (isConfirming()) return `${now}. ${labels().confirm}`;
    return isUnanswered() ? `${now}. ${hint()}` : now;
  };

  /** Name of the button: the door and what the next press does. */
  const buttonName = (): string => `${label()}: ${nextPress()}`;

  return { status, hint, buttonName, announcement };
}
