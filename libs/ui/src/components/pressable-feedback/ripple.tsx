import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { pressableFeedbackVariants } from "../../../styles/src/components/pressable-feedback/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { PressableFeedbackContext, whenGone } from "./context.ts";
import { followHostPress } from "./host-press.ts";
import { createRipplePress } from "./ripple-press.ts";

const SLOTS = pressableFeedbackVariants();

/** Props of the ripple, together with everything a `span` takes. */
export interface PressableFeedbackRippleProps extends ElementProps<"span"> {
  /** How long the circle takes to grow, in ms. @default 150 */
  duration?: number;
  /** How strong the tint is while the mouse is over the element. @default 0.08 */
  hoverOpacity?: number;
  /** How strong the circle is while the element is pressed. @default 0.12 */
  pressedOpacity?: number;
  /** The shortest time in ms that the circle shows, also after a quick tap. @default 225 */
  minimumPressDuration?: number;
  /** No circle on a press, while the element itself can still be pressed. */
  isDisabled?: boolean;
}

/**
 * A circle that grows from the finger over the whole element. Outside of a `PressableFeedback` it follows the
 * presses of the element it stands in, such as a `Button`.
 */
export const PressableFeedbackRipple = (props: PressableFeedbackRippleProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "duration",
    "hoverOpacity",
    "pressedOpacity",
    "minimumPressDuration",
    "isDisabled",
    "style",
  ]);
  const layers = useContext(PressableFeedbackContext);
  let element: HTMLElement | undefined;
  let stopFollowing: (() => void) | undefined;
  let isGone = false;
  const ripple = createRipplePress({
    element: () => element,
    isDisabled: () => local.isDisabled ?? false,
    shortestPress: () => local.minimumPressDuration ?? 225,
  });
  layers?.push(ripple);
  whenGone(() => {
    isGone = true;
    ripple.destroy();
    stopFollowing?.();
  });

  /** Follows the presses of the element around, unless the part is gone already. */
  const followHost = (node: HTMLElement): void => {
    if (!isGone) stopFollowing = followHostPress(node, ripple);
  };

  const { hoverOpacity, pressedOpacity } = local;
  const style = {
    "--pressable-feedback-ripple-duration": `${local.duration ?? 150}ms`,
    ...(hoverOpacity == null ? {} : { "--pressable-feedback-ripple-hover-opacity": String(hoverOpacity) }),
    ...(pressedOpacity == null
      ? {}
      : { "--pressable-feedback-ripple-pressed-opacity": String(pressedOpacity) }),
    ...styleOf(local.style),
  };
  return (
    <span
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.ripple, local.class)}
      data-slot="pressable-feedback-ripple"
      data-disabled={local.isDisabled ? "true" : undefined}
      {...rest}
      style={style}
      ref={(node: HTMLElement) => {
        element = node;
        if (layers) return;
        // Made in the browser it gets its parent after this call.
        if (node.parentElement) followHost(node);
        else queueMicrotask(() => followHost(node));
      }}
    >
      <span class={SLOTS.rippleSurface()} />
    </span>
  );
};
