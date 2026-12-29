import { moveFocus } from "../gestures/index.tsx";
import type { PromoParts } from "./parts.ts";
import type { PromoState } from "./types.ts";

/** Writes a state into the page: which parts are there, and which can be used. CSS does the rest. */
export function writeState(root: HTMLElement, parts: PromoParts, state: PromoState, code: string): void {
  const { acceptedCode, applyButton, input, removeButton } = parts;
  const isAccepted = state === "accepted";
  root.dataset.state = state;

  if (removeButton) removeButton.inert = !isAccepted;
  if (isAccepted) {
    if (acceptedCode) acceptedCode.textContent = input?.value ?? code;
    // Before the field goes, or the keyboard would be left nowhere.
    const active = root.ownerDocument.activeElement;
    if (active && (active === input || applyButton?.contains(active))) moveFocus(removeButton);
  }
  if (input) {
    input.readOnly = state === "checking";
    input.hidden = isAccepted;
  }
  if (applyButton) {
    applyButton.inert = state === "idle" || isAccepted;
    if (state === "checking") applyButton.setAttribute("aria-disabled", "true");
    else applyButton.removeAttribute("aria-disabled");
  }
}
