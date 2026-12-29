// Ported from HeroUI v3.2.6 packages/react/src/components/toast/toast.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { isFocusVisible } from "@rivetjs/cdk/interactions/focus-visible";

import { moveFocusFrom } from "./leave-focus.ts";

/** What decides whether keyboard and screen reader get to a toast. */
export interface ToastReach {
  /** Whether it is the newest toast, in front of the others. */
  isFrontmost: boolean;
  /** Whether the stack is open, with all toasts side by side. */
  isExpanded: boolean;
  /** Whether it is behind too many others to be seen. */
  isHidden: boolean;
  /** Whether it plays its exit animation. */
  isExiting: boolean;
}

/** Lets keyboard and screen reader in or keeps them out. Set on the element, as the cdk part takes none of these attributes. */
export function applyReach(toast: HTMLElement, reach: ToastReach): void {
  const { isFrontmost, isExpanded, isHidden, isExiting } = reach;
  const isGone = isHidden || isExiting;
  toast.tabIndex = isFrontmost || (isExpanded && !isGone) ? 0 : -1;
  if (!isGone) {
    toast.removeAttribute("aria-hidden");
    toast.removeAttribute("inert");
    return;
  }
  // Browsers refuse `aria-hidden` around the focus, so that moves first.
  if (toast.contains(toast.ownerDocument.activeElement)) moveFocusFrom(toast, isFocusVisible());
  toast.setAttribute("aria-hidden", "true");
  if (isExiting) dropControls(toast);
  else toast.setAttribute("inert", "");
}

/**
 * Takes the buttons of a closing toast out of the tab order. `inert` would also let the pointer through, and the stack would fold
 * under a cursor that rests on the toast.
 */
function dropControls(toast: HTMLElement): void {
  for (const control of toast.querySelectorAll<HTMLElement>("button, a")) control.tabIndex = -1;
}
