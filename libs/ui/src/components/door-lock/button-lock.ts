import { attachDoorLock } from "@rivetjs/cdk/door-lock";
import type { DoorLockController, DoorLockFace, DoorLockOptions } from "@rivetjs/cdk/door-lock";
import { untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import type { Countdown } from "./countdown.ts";

/** The props that go to the behaviour as they are. */
export interface HoldProps {
  /** How long to hold, in milliseconds. @default 700 */
  duration?: number;
  /** Turns off the haptic ticks for holding and answers. */
  isSilent?: boolean;
}

/** What the behaviour of the button gets from the root. */
interface ButtonLockParts {
  /** Finds the button of the moment. */
  findButton: () => HTMLButtonElement | undefined;
  /** The face the page was sent with, for a button that is touched before anything was shown. */
  firstFace: () => DoorLockFace;
  /** Whether people are kept from pressing anything. */
  isDisabled: () => boolean;
  /** Set while the lock waits for a second press. */
  isConfirming: Signal<boolean>;
  /** Called with `true` to lock and with `false` to unlock. */
  put: (isLocked: boolean) => void;
  /** The clock of an open door that locks itself. */
  countdown: Countdown;
}

/**
 * Keeps the behaviour on the button of the moment. An app may take the button away and draw it again: then the old one is let go and
 * the new one is attached at its first use.
 */
export function createButtonLock(props: HoldProps, parts: ButtonLockParts) {
  const { countdown, findButton, firstFace, isConfirming, isDisabled, put } = parts;
  let attached: DoorLockController | undefined;
  let attachedTo: HTMLButtonElement | undefined;
  let shownFace: DoorLockFace | undefined;

  /** What a hold and a tap do. Getters, so that a live prop is read at each use. */
  const optionsFor = (button: HTMLButtonElement): DoorLockOptions => {
    const options: DoorLockOptions = {
      face: shownFace ?? firstFace(),
      get duration() {
        return untrack(() => props.duration);
      },
      get isDisabled() {
        return untrack(isDisabled) || button.disabled;
      },
      get isSilent() {
        return untrack(() => props.isSilent);
      },
      onUnlock: () => put(false),
      onLock: () => put(true),
      onConfirm: (isWaiting) => isConfirming.set(isWaiting),
    };
    return options;
  };

  /** The behaviour of the button, attached when it is asked for the first time. */
  const controller = (): DoorLockController | undefined =>
    untrack(() => {
      const button = findButton();
      if (!button) return undefined;
      if (attached && button === attachedTo) return attached;
      attached?.destroy();
      attachedTo = button;
      return (attached = attachDoorLock(button, optionsFor(button)));
    });

  /** Shows a new face on the button, and starts the clock of an open door. */
  const showFace = (next: DoorLockFace, relockAfter: number): void => {
    shownFace = next;
    const time = next === "unlocked" ? relockAfter : 0;
    attached?.show(next, time * 1000);
    countdown.start(time);
  };

  return {
    controller,
    /** Brings the button of the moment to this face. An open door is locked again after `relockAfter` seconds. */
    update(next: DoorLockFace, relockAfter: number): void {
      const isNewButton = findButton() !== attachedTo;
      controller();
      if (next !== shownFace) showFace(next, relockAfter);
      // A button that comes later shows what is left of the time.
      else if (isNewButton && countdown.seconds()) attached?.show(next, countdown.timeLeft());
    },

    /** Lets go of the button when the lock is taken away. */
    destroy(): void {
      attached?.destroy();
    },
  };
}
