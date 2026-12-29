import type { Put } from "./film.ts";
import { partSelector, partsOf } from "./parts.ts";

/**
 * Finds the groups that a narrow menu has no room for. Each is a window that ends where the menu does, as long as the menu is on its way:
 * its content stands still behind it, so nothing hangs out over the page and nothing is squeezed.
 */
export const windowsIn = (root: Element): HTMLElement[] => partsOf(root, "window");

/** Tells whether something stands inside such a group, and so goes nowhere by itself. */
export const isInWindow = (element: Element): boolean =>
  !!element.parentElement?.closest(partSelector("window"));

/** Tells whether something stands in such a group or around one. The room of the group comes and goes at once, and must not move it. */
export const isAtWindow = (element: Element): boolean =>
  !!element.closest(partSelector("window")) || !!element.querySelector(partSelector("window"));

/** Gives a window the round corners of the one box in it, so the box keeps its corners while the edge comes over it. */
export function roundWindow(window: HTMLElement): void {
  const [box, ...others] = window.children;
  window.style.borderRadius = box && !others.length ? getComputedStyle(box).borderRadius : "";
}

/** Leaves the corners of a window to the stylesheet. */
export const forgetWindow = (window: HTMLElement): void => void (window.style.borderRadius = "");

/** Puts a window where the edge of the menu is, and its content where it stood. */
export function placeWindow(put: Put, window: HTMLElement, x: number): void {
  put(window, { x });
  for (const child of window.children) put(child as HTMLElement, { x: -x });
}
