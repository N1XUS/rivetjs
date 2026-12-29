// Ported from HeroUI v3.2.6 packages/react/src/components/toast/toast.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).

/** A toast that can take the focus: neither closing nor hidden behind the others. */
const REACHABLE_TOAST = '[data-slot="toast"]:not([data-exiting="true"]):not([data-hidden="true"])';

/**
 * Takes the focus out of a toast that goes away. With the keyboard it moves to the nearest toast that stays, newer ones first.
 * With a pointer it leaves the region, so that the stack can fold and the countdowns go on.
 */
export function moveFocusFrom(toast: HTMLElement, isKeyboardFocus: boolean): void {
  const next = isKeyboardFocus ? nextToast(toast) : undefined;
  if (next) next.focus();
  else (toast.ownerDocument.activeElement as HTMLElement | null)?.blur();
}

/** Finds the toast to go on with. The page has the newest first, each one in a list item of its own. */
function nextToast(toast: HTMLElement): HTMLElement | undefined {
  const item = toast.parentElement?.tagName === "LI" ? toast.parentElement : toast;
  return (
    nearestToast(item, "previousElementSibling") ??
    nearestToast(item, "nextElementSibling") ??
    anyOtherToast(toast)
  );
}

/** Walks from one list item to the next until there is a toast that can take the focus. */
function nearestToast(
  item: Element,
  step: "previousElementSibling" | "nextElementSibling",
): HTMLElement | undefined {
  for (let at = item[step]; at; at = at[step]) {
    const toast = at.firstElementChild ?? at;
    if (toast instanceof HTMLElement && toast.matches(REACHABLE_TOAST)) return toast;
  }
  return undefined;
}

/** Looks through the whole region, for toasts that an app puts into elements of its own. */
function anyOtherToast(toast: HTMLElement): HTMLElement | undefined {
  const region = toast.closest('[data-slot="toast-region"]');
  const all = region?.querySelectorAll<HTMLElement>(REACHABLE_TOAST) ?? [];
  return [...all].find((candidate) => candidate !== toast);
}
