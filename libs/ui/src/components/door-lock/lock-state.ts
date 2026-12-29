import { deviceFace } from "@rivetjs/cdk/device";
import type { DeviceFace } from "@rivetjs/cdk/device";
import type { DoorLockFace } from "@rivetjs/cdk/door-lock";
import { computed, signal, untrack } from "@rivetjs/reactivity";

import { readGiven, storeGiven } from "../../utils/given.ts";
import type { Given } from "../../utils/given.ts";

/** The props that say how the door is and what became of the last change. */
export interface DoorProps {
  /** Whether the door is locked: a value, an accessor or a two-way Signal. */
  value?: Given<boolean>;
  /** Whether the door is locked at first, when the component holds it. @default true */
  defaultValue?: boolean;
  /** What the lock was asked for and has not done yet: `true` to lock. */
  asked?: boolean | (() => boolean | undefined);
  /** The lock did not answer. `value` is still what is true. */
  isUnanswered?: boolean | (() => boolean);
  /** Called when the button was held long enough or tapped, or the time of `relockAfter` is over. `true`: lock it. */
  onChange?: (isLocked: boolean) => void;
}

/** How the door is, in one place, with a way to change it. */
export interface LockState {
  /** Whether the door is really locked, whatever was asked. */
  isLocked: () => boolean;
  /** What was asked and is not true yet: `true` to lock, `false` to unlock. */
  asked: () => boolean | undefined;
  /** How sure we are of the door: it is so, it was asked, or nobody answered. */
  answer: () => DeviceFace;
  /** Whether the lock did not answer the last change. */
  isUnanswered: () => boolean;
  /** How the door is, or what the lock was asked for. */
  face: () => DoorLockFace;
  /** Asks for another state: writes the Signal of the app or our own, then calls `onChange`. */
  put: (isLocked: boolean) => void;
}

/** Creates the state of a door, held by the app when it passes `value` and by the component otherwise. */
export function createLockState(props: DoorProps): LockState {
  const own = signal(untrack(() => props.defaultValue ?? true));

  /** Whether the door is locked, held by the app or by us. */
  const isLocked = (): boolean => readGiven(props.value) ?? own();
  /** What the lock was asked for and has not done yet. */
  const asked = (): boolean | undefined => readGiven(props.asked);

  const answer = computed(() =>
    deviceFace({ value: isLocked(), asked: asked(), isUnanswered: readGiven(props.isUnanswered) }),
  );
  const face = computed((): DoorLockFace => {
    if (answer() === "asked") return asked() ? "locking" : "unlocking";
    return isLocked() ? "locked" : "unlocked";
  });

  const state: LockState = {
    isLocked,
    asked,
    answer,
    isUnanswered: () => answer() === "unanswered",
    face,
    put(next) {
      storeGiven(
        untrack(() => props.value),
        own,
        next,
      );
      props.onChange?.(next);
    },
  };
  return state;
}
