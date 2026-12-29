/** Every word of the bar beside its `label`, to replace with those of your language. */
export interface SlideToConfirmLabels {
  /** What letting go at the end does: "Pay $48". It appears behind the thumb. @default "Confirm" */
  action: string;
  /** The answer when it worked. @default "Done" */
  done: string;
  /** Takes the place of `label` when `onConfirm` failed. A function gets the error. @default "Failed. Slide to retry" */
  error: string | ((error: unknown) => string);
  /** Said to a screen reader while the promise is open. @default "Please wait" */
  waiting: string;
  /** Said while keys move the thumb. `isReady`: Enter confirms now. @default "40%", then "Press Enter to confirm" */
  value: (percent: number, isReady: boolean) => string;
}

export const DEFAULT_LABELS: SlideToConfirmLabels = {
  action: "Confirm",
  done: "Done",
  error: "Failed. Slide to retry",
  waiting: "Please wait",
  value: (percent, isReady) => (isReady ? "Press Enter to confirm" : `${percent}%`),
};
