import { attachHold, clamp, tick } from "../gestures/index.tsx";
import { createConfirmation, createLockKeys } from "./lock-keys.ts";
import { createLockRing } from "./lock-ring.ts";
import { createLockSign } from "./lock-sign.ts";
import type { DoorLockController, DoorLockFace, DoorLockOptions } from "./types.ts";

const HOLD_TIME = 700;
/** A finger may tremble by this much. */
const SLACK = 14;

const controllers = new WeakMap<HTMLElement, DoorLockController>();

/** A round button that unlocks when it is held and locks with a tap. Its parts are listed in CLAUDE.md. */
export function attachDoorLock(button: HTMLElement, options: DoorLockOptions): DoorLockController {
  const existing = controllers.get(button);
  if (existing) return existing;

  let { face } = options;
  const ring = createLockRing(button);
  const sign = createLockSign(button, face === "unlocked");
  const confirmation = createConfirmation((isWaiting) => options.onConfirm?.(isWaiting));

  /** How long to hold, in milliseconds. */
  const duration = (): number => options.duration ?? HOLD_TIME;
  /** Tells whether a hold can start: the door is locked, and people may open it. */
  const isReady = (): boolean => face === "locked" && !options.isDisabled;
  /** Makes a step felt in the hand, unless the app wants it quiet. */
  const buzz = (ms: number): void => {
    if (!options.isSilent) tick(ms);
  };

  /* Holding --------------------------------------------------------------------------------------- */

  /** Starts to fill the ring. A finger may have been down for a while before this script came. */
  function startHold(elapsed = 0): void {
    ring.fill(duration(), elapsed);
    button.setAttribute("data-held", "");
    buzz(6);
  }

  /** Ends a hold that was too short: the ring runs back. */
  function giveUpHold(): void {
    button.removeAttribute("data-held");
    ring.empty();
  }

  /** Asks the app to unlock. The ring runs back when the app does not even ask the lock. */
  function unlock(): void {
    button.removeAttribute("data-held");
    buzz(24);
    options.onUnlock();
    confirmation.end();
    if (face === "locked") giveUpHold();
  }

  const hold = attachHold(button, {
    delay: duration(),
    slack: SLACK,
    canStart: isReady,
    onPress: (event) => startHold(clamp(performance.now() - (event.timeStamp || Infinity), 0, duration())),
    onHold: unlock,
    onAbandon: giveUpHold,
  });

  /* Pressing without a finger --------------------------------------------------------------------- */

  /** Counts a short press of a key or a screen reader: the first one asks, the second one unlocks. */
  function pressOnce(): void {
    if (confirmation.isWaiting()) unlock();
    else confirmation.start();
  }

  /** Locks an open door, or starts a hold on a locked one. Returns whether a hold has started. */
  function pressKey(): boolean {
    if (isReady()) {
      startHold();
      return true;
    }
    if (face === "unlocked" && !options.isDisabled) options.onLock();
    return false;
  }

  const keys = createLockKeys(button, {
    duration,
    press: pressKey,
    finish: unlock,
    giveUp: giveUpHold,
    pressOnce,
  });

  /* Showing --------------------------------------------------------------------------------------- */

  /** Shows and makes felt that the lock has done something. */
  function moveSign(isOpen: boolean): void {
    buzz(20);
    sign.move(isOpen);
  }

  /* Controller ------------------------------------------------------------------------------------ */

  const controller: DoorLockController = {
    press: hold.press,
    key: keys.handle,
    click(event) {
      if (options.isDisabled) return;
      if (face === "unlocked") {
        buzz(8);
        options.onLock();
      } else if (event.detail === 0 && isReady()) pressOnce();
    },
    show(next, opensFor) {
      const isNew = next !== face;
      if (!isNew && next !== "unlocked") return;
      const look = ring.look();
      face = next;
      confirmation.end();

      if (next === "unlocked") {
        if (isNew) moveSign(true);
        if (opensFor) ring.runDown(opensFor);
        else ring.clear();
      } else if (next === "locked") {
        if (sign.isUp()) moveSign(false);
        ring.fadeOut(look);
      } else ring.close(look);
    },
    cancel() {
      hold.cancel();
      keys.cancel();
    },
    destroy() {
      keys.destroy();
      confirmation.destroy();
      hold.destroy();
      sign.destroy();
      ring.clear();
      button.removeAttribute("data-held");
      controllers.delete(button);
    },
  };

  controllers.set(button, controller);
  return controller;
}
