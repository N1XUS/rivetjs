/** Finds the key of the thing that an event happened on. */
const keyOf = (target: EventTarget | null): string | undefined =>
  (target as Element | null)?.closest?.("[data-home-plan-thing]")?.getAttribute("data-home-plan-thing") ??
  undefined;

/**
 * Notices which thing is under the pointer and which one has the focus. `onChange` gets both keys. A finger makes a thing active only
 * while it is down. Returns how to stop.
 */
export function watchActiveThing(
  root: HTMLElement,
  onChange: (keys: readonly (string | undefined)[]) => void,
): () => void {
  let pointed: string | undefined;
  let focused: string | undefined;

  /** Follows the pointer from thing to thing. */
  const onPointer = (event: PointerEvent): void => {
    const isMouse = event.pointerType === "mouse";
    if (event.type === "pointerover" && !isMouse) return;
    const isLifted = !isMouse && (event.type === "pointerup" || event.type === "pointercancel");
    const key = isLifted || event.type === "pointerleave" ? undefined : keyOf(event.target);
    if (key === pointed) return;
    pointed = key;
    onChange([pointed, focused]);
  };

  /** Follows the focus of a keyboard from thing to thing. */
  const onFocus = (event: FocusEvent): void => {
    const isSeen = event.type === "focusin" && (event.target as Element).matches(":focus-visible");
    const key = isSeen ? keyOf(event.target) : undefined;
    if (key === focused) return;
    focused = key;
    onChange([pointed, focused]);
  };

  const pointers = ["pointerover", "pointerdown", "pointerup", "pointercancel", "pointerleave"] as const;
  const focuses = ["focusin", "focusout"] as const;
  for (const type of pointers) root.addEventListener(type, onPointer);
  for (const type of focuses) root.addEventListener(type, onFocus);
  return () => {
    for (const type of pointers) root.removeEventListener(type, onPointer);
    for (const type of focuses) root.removeEventListener(type, onFocus);
  };
}
