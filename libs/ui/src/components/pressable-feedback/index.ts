import { PressableFeedbackHoldConfirm } from "./hold-confirm.tsx";
import type { PressableFeedbackHoldConfirmProps } from "./hold-confirm.tsx";
import { PressableFeedbackProgressFeedback } from "./progress-feedback.tsx";
import type { PressableFeedbackProgressFeedbackProps } from "./progress-feedback.tsx";
import type { PressableFeedbackHighlightProps } from "./props.ts";
import { PressableFeedbackRipple } from "./ripple.tsx";
import type { PressableFeedbackRippleProps } from "./ripple.tsx";
import { PressableFeedbackHighlight, PressableFeedbackRoot } from "./root.tsx";
import type { PressableFeedbackRootProps } from "./root.tsx";

/** A button that shows its presses with layers: a tint, a ripple, a long press or a progress. */
export const PressableFeedback = Object.assign(PressableFeedbackRoot, {
  Root: PressableFeedbackRoot,
  Highlight: PressableFeedbackHighlight,
  Ripple: PressableFeedbackRipple,
  HoldConfirm: PressableFeedbackHoldConfirm,
  ProgressFeedback: PressableFeedbackProgressFeedback,
});

/** The props of all parts by name, such as `PressableFeedback["RippleProps"]`. */
export type PressableFeedback = {
  Props: PressableFeedbackRootProps;
  RootProps: PressableFeedbackRootProps;
  HighlightProps: PressableFeedbackHighlightProps;
  RippleProps: PressableFeedbackRippleProps;
  HoldConfirmProps: PressableFeedbackHoldConfirmProps;
  ProgressFeedbackProps: PressableFeedbackProgressFeedbackProps;
};

export {
  PressableFeedbackRoot,
  PressableFeedbackHighlight,
  PressableFeedbackRipple,
  PressableFeedbackHoldConfirm,
  PressableFeedbackProgressFeedback,
};
export type {
  PressableFeedbackRootProps,
  PressableFeedbackRootProps as PressableFeedbackProps,
  PressableFeedbackHighlightProps,
  PressableFeedbackRippleProps,
  PressableFeedbackHoldConfirmProps,
  PressableFeedbackProgressFeedbackProps,
};

export { pressableFeedbackVariants } from "../../../styles/src/components/pressable-feedback/index.ts";
export type { PressableFeedbackVariants } from "../../../styles/src/components/pressable-feedback/index.ts";
