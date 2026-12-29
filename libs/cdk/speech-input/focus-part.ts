import { moveFocus } from "../gestures/focus.ts";
import type { SpeechRoot } from "./types.ts";

/** Moves the focus to a button of the next step, unless the visitor went to a field somewhere else. */
export function focusPart(root: SpeechRoot, part: "trigger" | "confirm"): void {
  if (!root) return;
  // After the parts of the new step are in the page.
  setTimeout(() => {
    const active = document.activeElement;
    if (active && active !== document.body && !root.contains(active)) return;
    moveFocus(root.querySelector<HTMLElement>(`[data-speech-${part}]`));
  });
}
