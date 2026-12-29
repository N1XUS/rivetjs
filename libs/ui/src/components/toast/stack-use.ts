// Ported from HeroUI v3.2.6 packages/react/src/components/toast/toast.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { Signal } from "@rivetjs/reactivity";

/**
 * Follows whether somebody uses the stack: a pointer rests on it or the focus is in it. Touch does not count, so the stack stays
 * folded on a phone. The listeners end with `signal`.
 */
export function watchStackUse(region: HTMLElement, isInUse: Signal<boolean>, signal: AbortSignal): void {
  const page = region.ownerDocument;
  let isPointerInside = false;

  /** Opens the stack for a mouse or a pen. */
  const onPointer = (event: PointerEvent): void => {
    if (event.pointerType === "touch") return;
    isPointerInside = true;
    isInUse.set(true);
  };
  /** Folds the stack once the pointer is elsewhere and the focus too. */
  const onPointerGone = (event: PointerEvent): void => {
    if (event.pointerType === "touch") return;
    isPointerInside = false;
    endUnlessFocused();
  };
  /** The focus is asked for now: no event tells reliably that a toast went away with the focus in it. */
  const endUnlessFocused = (): void => {
    if (!isPointerInside && !region.contains(page.activeElement)) isInUse.set(false);
  };
  /** Folds the stack unless the focus only moved on inside it. */
  const onFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget;
    if (!(next instanceof Node && region.contains(next))) endUnlessFocused();
  };
  /** No browser says that the pointer left when the toast under it went away. The next thing it is over does. */
  const onPointerAnywhere = (event: PointerEvent): void => {
    if (!region.contains(event.target as Node)) onPointerGone(event);
  };
  /** Folds the stack, also under a resting pointer. The focus goes too, or it would open the stack again. */
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape") return;
    if (region.contains(page.activeElement)) (page.activeElement as HTMLElement).blur();
    isPointerInside = false;
    isInUse.set(false);
  };

  region.addEventListener("pointerenter", onPointer, { signal });
  // The stack can move under a pointer that rests, which then moves without entering.
  region.addEventListener("pointermove", onPointer, { signal });
  region.addEventListener("pointerleave", onPointerGone, { signal });
  region.addEventListener("focusin", () => isInUse.set(true), { signal });
  region.addEventListener("focusout", onFocusOut, { signal });
  region.addEventListener("keydown", onKeyDown, { signal });
  page.addEventListener("pointerover", onPointerAnywhere, { capture: true, signal });
}
