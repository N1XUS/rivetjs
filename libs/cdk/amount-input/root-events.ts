import { controlIn } from "../gestures/index.tsx";
import type { AmountParts } from "./parts.ts";

/** What the events of the root can cause. */
interface RootActions {
  /** Takes an event that may be for a key of the keypad. */
  press(event: Event): void;
  /** Closes the result after a press on Done. */
  close(): void;
  /** Tells whether an amount can be typed right now. */
  isIdle(): boolean;
}

/** Listens on the root for the keypad, for Done and for a mouse on the number. Returns what stops it. */
export function listenToRoot(root: HTMLElement, parts: AmountParts, actions: RootActions): () => void {
  /** Closes the result, or passes a click on to the keypad. */
  const onClick = (event: Event): void => {
    if ((event.target as Element).closest("[data-amount-done]")) actions.close();
    else actions.press(event);
  };

  /** Makes a mouse click on the number a click into the field. A finger has the keypad. */
  const focusField = (event: PointerEvent): void => {
    const { field } = parts;
    const target = event.target as Element;
    if (event.pointerType !== "mouse" || !field || target === field || !actions.isIdle()) return;
    // A button or a link of the app beside the number keeps its press.
    if (!target.closest("[data-amount-value]") || controlIn(target, root)) return;
    event.preventDefault();
    field.focus({ preventScroll: true });
  };

  root.addEventListener("pointerdown", actions.press);
  root.addEventListener("pointerdown", focusField);
  root.addEventListener("click", onClick);
  return () => {
    root.removeEventListener("pointerdown", actions.press);
    root.removeEventListener("pointerdown", focusField);
    root.removeEventListener("click", onClick);
  };
}
