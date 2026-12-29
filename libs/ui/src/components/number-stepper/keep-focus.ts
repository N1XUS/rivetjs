/** How long the press that took the last one away can still drop the focus, in milliseconds. */
const PRESS_TIME = 400;

/** Moves the focus to the plus button when it is in a group whose other parts are about to be hidden. */
export const keepFocus = (group: HTMLElement | null | undefined): void => {
  const page = group?.ownerDocument;
  const plus = group?.querySelector<HTMLElement>("[slot=increment]");
  if (!page || !plus || !group.contains(page.activeElement)) return;
  const time = performance.now();
  /** Takes the focus back once: the `mousedown` of that press finds a disabled button and drops it. */
  const takeBack = (event: FocusEvent): void => {
    if (event.relatedTarget || !page.hasFocus() || performance.now() - time >= PRESS_TIME) return;
    queueMicrotask(() => plus.focus({ preventScroll: true }));
  };
  plus.focus({ preventScroll: true });
  plus.addEventListener("focusout", takeBack, { once: true });
};
