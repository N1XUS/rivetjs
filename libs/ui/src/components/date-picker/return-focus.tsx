import { clientEvent } from "@rivetjs/runtime/dom";

/**
 * Gives the focus back to the button of a date picker when its calendar closes, but only after a key was used:
 * somebody with a mouse has no use for a focus ring there. Call what it returns when the calendar opens or closes.
 */
export function useReturnFocus(triggerId: string): (isOpen: boolean) => void {
  let isWatching = false;
  let hasUsedKey = false;
  // Shortcuts with Ctrl, Alt or Cmd do not count.
  clientEvent(
    window,
    "keydown",
    (event: KeyboardEvent) => {
      if (isWatching && !event.metaKey && !event.ctrlKey && !event.altKey) hasUsedKey = true;
    },
    { capture: true, standalone: false },
  );
  return (isOpen) => {
    // A frame later, when the calendar is gone.
    if (!isOpen && hasUsedKey) requestAnimationFrame(() => document.getElementById(triggerId)?.focus());
    isWatching = isOpen;
    hasUsedKey = false;
  };
}
