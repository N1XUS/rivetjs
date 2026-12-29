/** The words of the tour, to replace with those of your language. */
export interface TourLabels {
  /** On the button that goes one step on. */
  next: string;
  /** On the button that goes one step back. */
  back: string;
  /** In place of `next` on the last step. */
  done: string;
  /** Name of the button with the cross. */
  close: string;
  /** What a screen reader hears before the title. */
  step: (step: number, count: number) => string;
}

export const DEFAULT_LABELS: TourLabels = {
  next: "Next",
  back: "Back",
  done: "Done",
  close: "End the tour",
  step: (step, count) => `Step ${step} of ${count}`,
};
