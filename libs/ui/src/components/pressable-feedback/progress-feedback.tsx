import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { pressableFeedbackVariants } from "../../../styles/src/components/pressable-feedback/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { splitLive } from "../../utils/live.tsx";
import { PressableFeedbackContext, whenGone } from "./context.ts";
import type { SweepProps } from "./props.ts";

const SLOTS = pressableFeedbackVariants();

/** Props of the layer that shows a progress after a press. `duration` is how long the progress takes. */
export interface PressableFeedbackProgressFeedbackProps extends SweepProps {
  /** How long the sweep takes back when it is cleared, in ms. @default 300 */
  releaseDuration?: number;
  /** Clears the sweep by itself some time after it has arrived. @default true */
  autoReset?: boolean;
  /** How long the full sweep stays before it is cleared, in ms. @default 1500 */
  resetDelay?: number;
  /** Called when the sweep is cleared and the button is ready for another press. */
  onReset?: () => void;
}

/** Sweeps over the button once after a press. Presses during the sweep do not start it again. */
export const PressableFeedbackProgressFeedback = (
  props: PressableFeedbackProgressFeedbackProps,
): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "children",
    "duration",
    "releaseDuration",
    "sweep",
    "autoReset",
    "resetDelay",
    "isDisabled",
    "onComplete",
    "onReset",
    "style",
  ]);
  const layers = useContext(PressableFeedbackContext);
  let element: HTMLElement | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  whenGone(() => clearTimeout(timer));

  /** Clears the sweep, so that the next press starts a new one. */
  const reset = (): void => {
    element?.removeAttribute("data-complete");
    local.onReset?.();
  };
  /** The sweep has arrived: shows it, tells the app, and clears it later. */
  const complete = (): void => {
    if (!element) return;
    element.setAttribute("data-complete", "true");
    element.removeAttribute("data-progressing");
    local.onComplete?.();
    if (local.autoReset !== false) timer = setTimeout(reset, local.resetDelay ?? 1500);
  };
  layers?.push({
    press() {
      if (!element?.isConnected || local.isDisabled) return;
      if (element.hasAttribute("data-progressing") || element.hasAttribute("data-complete")) return;
      element.setAttribute("data-progressing", "true");
      timer = setTimeout(complete, local.duration ?? 2000);
    },
  });

  const style = {
    "--pressable-feedback-progress-feedback-duration": `${local.duration ?? 2000}ms`,
    "--pressable-feedback-progress-feedback-release-duration": `${local.releaseDuration ?? 300}ms`,
    ...styleOf(local.style),
  };
  return (
    <span
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.progressFeedback, local.class)}
      data-slot="pressable-feedback-progress-feedback"
      data-sweep={local.sweep ?? "right"}
      {...rest}
      style={style}
      ref={(node: HTMLElement) => (element = node)}
    >
      {local.children}
    </span>
  );
};
