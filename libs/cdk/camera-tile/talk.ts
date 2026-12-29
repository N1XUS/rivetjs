import { attachHold, tick } from "../gestures/index.tsx";
import type { Gesture } from "../gestures/index.tsx";
import type { CameraParts } from "./parts.ts";
import type { CameraTileOptions } from "./types.ts";
import { createVoiceBars } from "./voice-bars.ts";

/** Wait before a press counts, in milliseconds: a finger that only brushes the button opens no microphone. */
const HOLD = 120;
/** Pixels a finger may move before the press is over. */
const SLACK = 40;

/** What the button to talk needs to know from the tile, and tells it. */
interface TalkActions {
  /** Tells whether there is somebody to talk to right now. */
  canTalk(): boolean;
  /** Called before the microphone opens, to show what one is talking to. */
  onStart(): void;
}

/** The button that is held to talk, with a finger or with a key. */
export function createTalk(
  root: HTMLElement,
  parts: CameraParts,
  options: CameraTileOptions,
  actions: TalkActions,
) {
  const bars = createVoiceBars(parts, options);
  let isTalking = false;
  let hold: Gesture | undefined;
  let heldButton: HTMLElement | undefined;

  /** Marks the button as pressed, before it is sure that somebody talks. */
  const setPressed = (isPressed: boolean): void =>
    void parts.talkButton?.toggleAttribute("data-pressed", isPressed);

  /** Opens or closes the microphone and tells the app. */
  const setTalking = (isOn: boolean): void => {
    if (isOn === isTalking) return;
    isTalking = isOn;
    parts.talkButton?.toggleAttribute("data-talking", isOn);
    if (isOn) {
      actions.onStart();
      tick(12);
      bars.start();
    } else bars.stop();
    options.onTalk?.(isOn ? "start" : "stop");
  };

  /** Lets go of the button, whoever holds it. */
  const release = (): void => {
    setPressed(false);
    setTalking(false);
  };

  /** Attaches the hold to the button at its first press, and again when the app draws another button. */
  const holdOn = (button: HTMLElement): Gesture => {
    if (hold && heldButton === button) return hold;
    hold?.destroy();
    heldButton = button;
    hold = attachHold(button, {
      delay: HOLD,
      slack: SLACK,
      canStart: () => actions.canTalk() && !isSwitchedOff(button),
      onPress: () => setPressed(true),
      onHold: () => setTalking(true),
      onEnd: release,
      onAbandon() {
        setPressed(false);
        options.onTalk?.("short");
      },
    });
    return hold;
  };

  /** Ends the talk when its key goes up. */
  const onKeyUp = (event: KeyboardEvent): void => {
    if (event.target === parts.talkButton && isTalkKey(event)) release();
  };
  /** Ends the talk when the focus leaves, because no key would do it any more. */
  const onFocusOut = (event: FocusEvent): void => {
    if (event.target === parts.talkButton) release();
  };
  root.addEventListener("keyup", onKeyUp);
  root.addEventListener("focusout", onFocusOut);

  return {
    release,
    /** Takes a press on the button, also the one that woke up the page. */
    press: (button: HTMLElement, event: PointerEvent): void => holdOn(button).press(event),
    /** Lets go of the finger, as if the system had taken it. */
    cancel: (): void => hold?.cancel(),

    /** Talks as long as Space or Enter is down on the button. */
    key(event: KeyboardEvent): void {
      if (!isTalkKey(event) || event.repeat) return;
      if (!actions.canTalk() || isSwitchedOff(event.target as Element)) return;
      event.preventDefault();
      setPressed(true);
      setTalking(true);
    },

    /** Closes the microphone and stops to listen for keys. */
    destroy(): void {
      hold?.destroy();
      bars.stop();
      root.removeEventListener("keyup", onKeyUp);
      root.removeEventListener("focusout", onFocusOut);
    },
  };
}

/** Tells whether this key talks while it is down. */
const isTalkKey = ({ key }: KeyboardEvent): boolean => key === " " || key === "Enter";

/** Tells whether the app switched the button off: then no finger and no key opens the microphone. */
const isSwitchedOff = (button: Element): boolean => button.matches(":disabled, [aria-disabled=true]");
