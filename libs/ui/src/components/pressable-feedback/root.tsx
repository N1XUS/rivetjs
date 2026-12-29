import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import type { PressEvent } from "@rivetjs/cdk/interactions/press";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { pressableFeedbackVariants } from "../../../styles/src/components/pressable-feedback/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { PressableFeedbackContext, type PressLayer } from "./context.ts";
import type { PressableFeedbackHighlightProps } from "./props.ts";

const SLOTS = pressableFeedbackVariants();

/** Props of the root: everything the cdk `Button` takes. */
export interface PressableFeedbackRootProps extends ButtonPrimitiveProps {
  /** The layers and the words of the button, or a function that gets the state of the button. */
  children?: Content | ((values: ButtonRenderProps) => Content);
}

/** A button without a look of its own that tells the layers inside about every press. */
export function PressableFeedbackRoot(props: PressableFeedbackRootProps): JSX.Element {
  const [local, rest] = splitLive(props, ["class", "children", "onPressStart", "onPressEnd", "onPress"]);
  const layers: PressLayer[] = [];
  const className = composeTwRenderProps(local.class as never, SLOTS.base());
  /** Runs one step of the press in every layer, in the order in which they stand. */
  const tellLayers = (step: keyof PressLayer, event: PressEvent): void => {
    for (const layer of layers) layer[step]?.(event);
  };
  const handlers: Pick<ButtonPrimitiveProps, "onPressStart" | "onPressEnd" | "onPress"> = {
    onPressStart: (event) => {
      tellLayers("start", event);
      local.onPressStart?.(event);
    },
    onPressEnd: (event) => {
      tellLayers("end", event);
      local.onPressEnd?.(event);
    },
    onPress: (event) => {
      tellLayers("press", event);
      local.onPress?.(event);
    },
  };
  /** The button, made inside of the provider so that its layers find the context. */
  const content = () => (
    <ButtonPrimitive
      data-slot="pressable-feedback"
      {...(rest as object)}
      {...handlers}
      class={className as never}
    >
      {local.children as never}
    </ButtonPrimitive>
  );
  return (
    <Provider token={PressableFeedbackContext} value={layers}>
      {content()}
    </Provider>
  );
}

/** A tint over the whole element while it is hovered or pressed. It is styles alone and works in any element. */
export const PressableFeedbackHighlight = (props: PressableFeedbackHighlightProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <span
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.highlight, local.class)}
      data-slot="pressable-feedback-highlight"
      {...rest}
    />
  );
};
