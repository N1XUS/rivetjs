/** How long a second press counts as the answer to the first. */
const CONFIRM_TIME = 4000;

/** What a key on the lock can cause. */
interface KeyActions {
  /** How long a key has to be held, in milliseconds. */
  duration(): number;
  /** Starts what the key does. Returns `true` when it has to be held from now on. */
  press(): boolean;
  /** Called when the key was held long enough. */
  finish(): void;
  /** Called when a held key was let go, or lost, too early. */
  giveUp(): void;
  /** Called after a short press, once the hold was given up. */
  pressOnce(): void;
}

/** Turns Enter and Space on the button into a hold or into one short press. */
export function createLockKeys(button: HTMLElement, actions: KeyActions) {
  let pressedKey: string | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** Lets go of the key. Returns whether it was still being held. */
  const cancel = (): boolean => {
    const wasHeld = timer !== undefined;
    clearTimeout(timer);
    timer = pressedKey = undefined;
    if (wasHeld) actions.giveUp();
    return wasHeld;
  };

  /** Starts to count when a key goes down. */
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.repeat || pressedKey || !actions.press()) return;
    pressedKey = event.key;
    timer = setTimeout(() => {
      timer = undefined;
      actions.finish();
    }, actions.duration());
  };

  /** A press that was too short for a hold still counts as one press. */
  const onKeyUp = (event: KeyboardEvent): void => {
    if (pressedKey === event.key && cancel()) actions.pressOnce();
  };

  button.addEventListener("blur", cancel);
  return {
    cancel,
    /** Takes a key event of the button and ignores all keys but Enter and Space. */
    handle(event: KeyboardEvent): void {
      if (event.key !== " " && event.key !== "Enter") return;
      // A button would be clicked by them.
      event.preventDefault();
      if (event.type === "keyup") onKeyUp(event);
      else onKeyDown(event);
    },
    /** Lets go of the key and stops listening to the button. */
    destroy(): void {
      cancel();
      button.removeEventListener("blur", cancel);
    },
  };
}

/** Waits for the second press of somebody without a pointer, and reports when the wait begins and ends. */
export function createConfirmation(onChange: (isWaiting: boolean) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** Ends the wait, if there is one. */
  const end = (): void => {
    if (timer === undefined) return;
    clearTimeout(timer);
    timer = undefined;
    onChange(false);
  };

  return {
    end,
    /** Tells whether one press was made and the next one unlocks. */
    isWaiting: (): boolean => timer !== undefined,
    /** Starts the wait after the first press. */
    start(): void {
      timer = setTimeout(end, CONFIRM_TIME);
      onChange(true);
    },
    /** Stops the clock without telling anybody. */
    destroy: (): void => clearTimeout(timer),
  };
}
