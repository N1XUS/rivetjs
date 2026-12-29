import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { ElementProps } from "../../utils/part-props.ts";

/** Props of a layer that is only drawn: everything a `span` takes. */
export type PressableFeedbackHighlightProps = ElementProps<"span">;

/** What the two layers have in common that sweep over the root from one edge to the other. */
export interface SweepProps extends ElementProps<"span"> {
  /** How long the sweep takes until the action counts, in ms. @default 2000 */
  duration?: number;
  /** The edge that the sweep moves to. @default "right" */
  sweep?: "right" | "left" | "down" | "up";
  /** Keeps the layer at rest while the button itself can still be pressed. */
  isDisabled?: boolean;
  /** Called when the sweep has reached the other edge. */
  onComplete?: () => void;
  /** What shows on the sweep, usually the words of the button in another color. */
  children?: Content;
}
