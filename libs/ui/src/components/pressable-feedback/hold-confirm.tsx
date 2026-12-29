import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { pressableFeedbackVariants } from "../../../styles/src/components/pressable-feedback/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { splitLive } from "../../utils/live.tsx";
import { PressableFeedbackContext, whenGone } from "./context.ts";
import type { SweepProps } from "./props.ts";

const SLOTS = pressableFeedbackVariants();

/** Props of the layer for an action that needs a long press. `duration` is how long to hold. */
export interface PressableFeedbackHoldConfirmProps extends SweepProps {
  /** How long the sweep takes back when somebody lets go too early, in ms. @default 200 */
  releaseDuration?: number;
  /** Clears the sweep when the press that completed it ends. @default true */
  resetOnComplete?: boolean;
}

/** Sweeps over the button while it is held, and confirms when the sweep has arrived. Letting go takes it back. */
export const PressableFeedbackHoldConfirm = (props: PressableFeedbackHoldConfirmProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "children",
    "duration",
    "releaseDuration",
    "sweep",
    "resetOnComplete",
    "isDisabled",
    "onComplete",
    "style",
  ]);
  const layers = useContext(PressableFeedbackContext);
  let element: HTMLElement | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  whenGone(() => clearTimeout(timer));

  /** The hold was long enough: shows it and tells the app. */
  const complete = (): void => {
    if (!element) return;
    element.setAttribute("data-complete", "true");
    element.removeAttribute("data-holding");
    local.onComplete?.();
  };
  layers?.push({
    start() {
      if (!element?.isConnected || local.isDisabled) return;
      if (element.hasAttribute("data-complete") || element.hasAttribute("data-holding")) return;
      element.setAttribute("data-holding", "true");
      clearTimeout(timer);
      timer = setTimeout(complete, local.duration ?? 2000);
    },
    end() {
      if (!element?.isConnected) return;
      clearTimeout(timer);
      element.removeAttribute("data-holding");
      if (local.resetOnComplete !== false) element.removeAttribute("data-complete");
    },
  });

  const style = {
    "--pressable-feedback-hold-confirm-duration": `${local.duration ?? 2000}ms`,
    "--pressable-feedback-hold-confirm-release-duration": `${local.releaseDuration ?? 200}ms`,
    ...styleOf(local.style),
  };
  return (
    <span
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.holdConfirm, local.class)}
      data-slot="pressable-feedback-hold-confirm"
      data-sweep={local.sweep ?? "right"}
      {...rest}
      style={style}
      ref={(node: HTMLElement) => (element = node)}
    >
      {local.children}
    </span>
  );
};
