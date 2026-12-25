// Focus of a palette: the field has it at once, and the keyboard of a phone brings no focus rings. A `.ts` module: it reads `document`.
import { setInteractionModality, setupGlobalFocusEvents } from "@rivetjs/cdk/interactions/focus-visible";

/** Whether a key was the last thing used: what is opened with ⌘K is there at once. */
let isKey = false;
if (typeof document !== "undefined")
  for (const type of ["keydown", "pointerdown"]) document.addEventListener(type, (event) => (isKey = event.type === "keydown"), true);
export const isKeyLast = (): boolean => isKey;

/** Keys nobody finds on a phone: with them somebody walks through the list, and sees the focus ring. */
const WALKS = /^(Arrow|Page|Tab|Escape|Home|End)/;
let isWatching = false;
let isTouchKeyboard = false;
/** Letters and "Go" of the keyboard on a touch screen are no reason for focus rings, neither on the first hit nor on the trigger afterwards. */
function watchTouchKeyboard(): void {
  if (isWatching) return;
  isWatching = true;
  // Its listeners first: they take every key for a reason.
  setupGlobalFocusEvents();
  // The field passes its keys on to the list: they come twice, and the list notes them once more. The letter itself comes after that.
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
 * The field has the focus as soon as the palette is in the page. By itself it waits for every CSS transition on the page when a screen reader
 * may be in use, and a button that is pressed with Enter looks like one: the first letters would be lost.
 */
export function focusField(overlay: HTMLElement): void {
  watchTouchKeyboard();
  if (!overlay.contains(overlay.ownerDocument.activeElement)) overlay.querySelector<HTMLElement>("input[autofocus]")?.focus({ preventScroll: true });
}
