import { animateAfter, directionOf, reducesMotion } from "../gestures/index.tsx";
import { fadeUp } from "./fade-up.ts";
import type { AmountParts } from "./parts.ts";
import type { AmountInputOptions } from "./types.ts";

const APPEAR = { distance: 12, delay: 330 };
const FILL_DELAY = 700;
const CLOSE_AFTER = 4200;
const LEAVE = 140;
/** A mouse that moves less only rests there, where Send was. */
const REST_SLACK = 5;

/** What the button needs to know, and what it does when it is full. */
interface DoneActions {
  /** Tells whether the result is still on the page. */
  isSent(): boolean;
  /** Closes the result when nobody did. */
  close(): void;
}

/**
 * The button that closes the result, and fills up until the result closes by itself. That never happens under somebody's eyes: a
 * mouse that moves on it, keyboard focus and a hidden tab hold it.
 */
export function createDoneButton(
  root: HTMLElement,
  parts: AmountParts,
  options: AmountInputOptions,
  actions: DoneActions,
) {
  const document = root.ownerDocument;
  let filling: Animation | undefined;
  let leaving: Animation | undefined;
  let watched: HTMLElement | null = null;
  let isHeld = false;
  /** Where the mouse was when it was first seen on the button. */
  let restsAt: [x: number, y: number] | undefined;

  /** Lets the button fill on, or holds it while somebody is there. */
  const updateFilling = (): void => {
    if (!filling || filling.playState === "finished") return;
    if (isHeld || parts.doneButton?.matches(":focus-visible") || document.hidden) filling.pause();
    else filling.play();
  };

  /** Holds the button once the mouse has really moved on it. */
  const onPointerMove = (event: PointerEvent): void => {
    if (event.pointerType !== "mouse" || isHeld) return;
    restsAt ??= [event.clientX, event.clientY];
    if (Math.hypot(event.clientX - restsAt[0], event.clientY - restsAt[1]) <= REST_SLACK) return;
    isHeld = true;
    updateFilling();
  };

  /** Lets go of the button when the mouse has left it. */
  const onPointerLeave = (): void => {
    restsAt = undefined;
    isHeld = false;
    updateFilling();
  };

  /** Starts or stops to notice whether somebody is on the button. */
  const watch = (isOn: boolean): void => {
    const change = isOn ? "addEventListener" : "removeEventListener";
    if (isOn) watched = parts.doneButton;
    watched?.[change]("pointermove", onPointerMove as EventListener);
    watched?.[change]("pointerleave", onPointerLeave);
    watched?.[change]("focus", updateFilling);
    watched?.[change]("blur", updateFilling);
    document[change]("visibilitychange", updateFilling);
  };

  /** Fades the button as it is, with its fill, under the one that comes back. */
  const fadeOut = (): void => {
    const { doneButton: button } = parts;
    const filled = filling;
    filling = undefined;
    if (filled) filled.onfinish = null;
    filled?.pause();
    /** Hides the button and empties it for the next time. */
    const finish = (): void => {
      leaving = undefined;
      filled?.cancel();
      if (button && !actions.isSent()) button.hidden = true;
    };
    if (!button?.animate || reducesMotion()) return finish();

    const fade = button.animate([{ opacity: 1 }, { opacity: 0 }], { duration: LEAVE, fill: "forwards" });
    leaving = fade;
    fade.onfinish = () => {
      finish();
      fade.cancel();
    };
    fade.oncancel = () => {
      fade.onfinish = null;
      filled?.cancel();
    };
  };

  return {
    /** Puts the button there, also when it was still fading out. */
    show(): void {
      leaving?.cancel();
      if (parts.doneButton) parts.doneButton.hidden = false;
    },

    /** Lets the button fade in from below. */
    appear: () => fadeUp(parts.doneButton, APPEAR.distance, APPEAR.delay),

    /** Starts to fill the button. Somebody who asked for less motion gets no page that changes on its own. */
    startFilling(): void {
      const time = options.closeAfter ?? CLOSE_AFTER;
      const { doneFill } = parts;
      if (!doneFill?.animate || !time || reducesMotion()) return;
      watch(true);
      const frames = [{ transform: `translateX(${directionOf(root) * -101}%)` }, { transform: "none" }];
      filling = animateAfter(doneFill, FILL_DELAY, frames, { duration: time, fill: "both" });
      filling.onfinish = actions.close;
      updateFilling();
    },

    /** Takes the button away after the result was closed. */
    leave(): void {
      fadeOut();
      watch(false);
      onPointerLeave();
    },

    /** Stops the fill and the fade and no longer watches the mouse. */
    destroy(): void {
      watch(false);
      filling?.cancel();
      leaving?.cancel();
    },
  };
}
