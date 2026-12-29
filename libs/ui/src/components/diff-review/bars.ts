const BAR = "[data-diff-actions]";

/** Moves the focus between the pairs of buttons that belong to the changes. */
export interface BarFocus {
  /** Moves to the same button of the next change that waits. After the last answer the review itself takes the focus. */
  leave(button: Element): void;
  /** Moves to the same button one change up or down. `false` when the focus is not on a button of a change. */
  step(target: Element, by: 1 | -1): boolean;
}

/** Creates the focus moves for a review. The pairs are looked up at each press, because they go with their answers. */
export function createBarFocus(root: () => HTMLElement | undefined): BarFocus {
  /** Finds the pairs of buttons that are still there, from top to bottom. */
  const bars = (): HTMLElement[] => [...(root()?.querySelectorAll<HTMLElement>(BAR) ?? [])];

  /** Focuses the button of `to` at the place that `button` has in `from`, or the review when there is none. */
  const focusSame = (button: Element, from: Element, to: Element | undefined): void => {
    const place = [...from.querySelectorAll("button")].indexOf(button.closest("button")!);
    const next = to?.querySelectorAll<HTMLElement>("button")[place];
    (next ?? root())?.focus({ preventScroll: !next });
  };

  const focus: BarFocus = {
    leave(button) {
      const bar = button.closest<HTMLElement>(BAR);
      if (!bar?.contains(document.activeElement)) return;
      const all = bars();
      const at = all.indexOf(bar);
      focusSame(button, bar, all[at + 1] ?? all[at - 1]);
    },
    step(target, by) {
      const bar = target.closest<HTMLElement>(BAR);
      if (!bar) return false;
      const all = bars();
      const next = all[all.indexOf(bar) + by];
      if (next) focusSame(target, bar, next);
      return true;
    },
  };
  return focus;
}
