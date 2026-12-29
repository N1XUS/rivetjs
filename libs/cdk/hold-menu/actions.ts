/** What an action is called: `data-hold-name`, `aria-label`, or its text. */
export const nameOf = (item: HTMLElement): string =>
  (item.dataset.holdName ?? item.getAttribute("aria-label") ?? item.textContent ?? "").trim();

/** Whether an action can be chosen, by finger or by key. */
export const isUsable = (item: HTMLElement): boolean => !item.matches(":disabled, [aria-disabled=true]");

/** The action around the target of an event, if there is one. */
export const actionOf = (target: EventTarget | null): HTMLElement | undefined =>
  (target instanceof Element && target.closest<HTMLElement>("[data-hold-item]")) || undefined;

/** Moves the focus to an action. The page behind the layer does not scroll for it. */
export const focusItem = (item: HTMLElement | undefined): void => item?.focus({ preventScroll: true });
