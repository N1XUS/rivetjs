import type { HoldButtonState } from "@rivetjs/cdk/hold-button";

/** The words of the component, to replace with those of your language. */
export interface HoldButtonLabels {
  /** Shown and said after a press that was too short. @default "Press and hold" */
  hint: string;
  /** Shown and said when it happened. @default "Done" */
  done: string;
  /** Said when the promise of `onHold` was rejected. @default "That did not work" */
  failed: string | ((error: unknown) => string);
}

export const DEFAULT_LABELS: HoldButtonLabels = {
  hint: "Press and hold",
  done: "Done",
  failed: "That did not work",
};

/** Looks up a text: the one of the app, or ours. */
export type LabelOf = <K extends keyof HoldButtonLabels>(key: K) => HoldButtonLabels[K];

/** What a screen reader hears with a new state, empty for nothing. `error` comes with a failure. */
export const messageFor = (label: LabelOf, state: HoldButtonState, error: unknown): string => {
  if (state === "hint") return label("hint");
  if (state === "done") return label("done");
  if (error === undefined) return "";
  const failed = label("failed");
  return typeof failed === "function" ? failed(error) : failed;
};
