import type { AmountParts } from "./parts.ts";
import type { TypedAmount } from "./typed-amount.ts";
import type { AmountInputState } from "./types.ts";

/** Writes a state into the page: nothing but the result can be used until it is closed. CSS does the rest. */
export function writeState(root: HTMLElement, parts: AmountParts, state: AmountInputState): void {
  const { asides, field, note, pad, sendButton } = parts;
  const isBusy = state !== "idle";
  if (isBusy) root.setAttribute("data-state", state);
  else root.removeAttribute("data-state");

  for (const element of [pad, note, ...asides]) if (element) element.inert = isBusy;
  if (field) field.readOnly = isBusy;
  if (sendButton) {
    sendButton.tabIndex = state === "sent" ? -1 : 0;
    if (isBusy) sendButton.setAttribute("aria-disabled", "true");
    else sendButton.removeAttribute("aria-disabled");
  }
}

/** Marks an amount that is empty or too much, and lets only a good one be sent. */
export function writeChecks(
  root: HTMLElement,
  parts: AmountParts,
  amount: TypedAmount,
  isIdle: boolean,
): void {
  const { field, sendButton } = parts;
  root.toggleAttribute("data-empty", !amount.value);
  root.toggleAttribute("data-over", amount.isOver);
  field?.setAttribute("aria-invalid", String(amount.isOver));
  if (sendButton && isIdle) sendButton.disabled = !amount.canBeSent;
}
