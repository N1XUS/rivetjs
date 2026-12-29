import { setInteractionModality, setupGlobalFocusEvents } from "@rivetjs/cdk/interactions/focus-visible";

/** Whether a key was the last thing used. */
let isKey = false;
if (typeof document !== "undefined")
  for (const type of ["keydown", "pointerdown"])
    document.addEventListener(type, (event) => (isKey = event.type === "keydown"), true);
/** Whether a key opened the palette. Then it is there at once and does not travel. */
export const isKeyLast = (): boolean => isKey;

/** Keys nobody finds on a phone: with them somebody walks through the list, and sees the focus ring. */
const WALKS = /^(Arrow|Page|Tab|Escape|Home|End)/;
let isWatching = false;
/** Whether the keys come from the keyboard on a touch screen. */
let isTouchKeyboard = false;
/**
 * Keeps focus rings away while somebody types on a touch screen, on the first hit and on the trigger
 * afterwards.
 */
function watchTouchKeyboard(): void {
  if (isWatching) return;
  isWatching = true;
  // Its listeners first: they take every key for a reason.
  setupGlobalFocusEvents();
  /**
   * Takes a key of a touch screen for a touch. It runs again before the letter itself, because the field
   * hands its keys on to the list, which notes each one once more.
   */
  const onKey = (event: Event): void => {
    if (event.type === "keydown")
      isTouchKeyboard =
        !WALKS.test((event as KeyboardEvent).key) &&
        !!(event.target as Element).closest?.('[data-slot="command-dialog"]') &&
        matchMedia("(pointer: coarse)").matches;
    if (isTouchKeyboard) setInteractionModality("pointer");
  };
  for (const type of ["keydown", "beforeinput", "keyup"]) document.addEventListener(type, onKey, true);
}

/**
 * Puts the focus into the field as soon as the palette is in the page. By itself the field waits for every
 * CSS transition when a screen reader may be in use, and the first letters would be lost.
 */
export function focusField(overlay: HTMLElement): void {
  watchTouchKeyboard();
  if (!overlay.contains(overlay.ownerDocument.activeElement))
    overlay.querySelector<HTMLElement>("input[autofocus]")?.focus({ preventScroll: true });
}
