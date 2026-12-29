import { holderOf, moveFocus } from "@rivetjs/cdk/gestures";
import { untrack } from "@rivetjs/reactivity";

/** Keeps the focus in the home when the button that had it goes. */
export interface FocusMoves {
  /** Focuses the home itself, so that Escape and the arrow keys are still heard. */
  focusHome: () => void;
  /**
   * After the next change, focuses the part that replaces what was pressed. Nothing happens when the focus is elsewhere, or when `isKept`
   * says that what has it is still there.
   */
  focusNext: (selector: string, isKept?: (held: HTMLElement) => boolean) => void;
}

/** Creates the moves of the focus inside a home. */
export function createFocusMoves(root: () => HTMLElement | null | undefined): FocusMoves {
  const moves: FocusMoves = {
    focusHome() {
      const element = untrack(root);
      if (element && !element.hasAttribute("tabindex")) element.tabIndex = -1;
      moveFocus(element);
    },
    focusNext(selector, isKept) {
      const element = untrack(root);
      const held = element && holderOf(element.ownerDocument);
      if (!element || !held || !element.contains(held)) return;
      queueMicrotask(() => {
        if (isKept?.(held as HTMLElement)) return;
        const next = element.querySelector<HTMLElement>(selector);
        if (next) moveFocus(next);
        else moves.focusHome();
      });
    },
  };
  return moves;
}
