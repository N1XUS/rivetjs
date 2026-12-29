import type { SelectionMark } from "@rivetjs/cdk/selection-mark";

/** The ground of the chosen row, which moves to the next one. Its code is loaded when the list is drawn. */
export function createRowMark(list: () => HTMLElement | undefined) {
  let mark: SelectionMark | undefined;
  return {
    /** Fetches the motion. Gives back what ends it, also when it is not there yet. */
    attach(): () => void {
      let isGone = false;
      void import("@rivetjs/cdk/selection-mark").then(({ selectionMark }) => {
        if (isGone) return;
        mark = selectionMark({
          list,
          items: '[role="option"]',
          indicator: '[data-slot="model-picker-mark"]',
          axis: () => "y",
        });
      });
      return () => {
        isGone = true;
        mark?.end();
      };
    },

    /** Runs a change of the choice, and lets the ground follow from where it stood. */
    follow(change: () => void): void {
      mark?.note();
      change();
      // The rows say who is chosen once this event is over.
      queueMicrotask(() => mark?.go());
    },
  };
}
