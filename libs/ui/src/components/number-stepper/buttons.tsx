import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import type { PressEvent } from "@rivetjs/cdk/interactions/press";
import { NumberFieldStateContext } from "@rivetjs/cdk/number-field";
import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Minus, Plus, Trash2 } from "lucide";

import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { NumberStepperContext, slotsOf } from "./context.ts";
import { endEditingByButton } from "./editing.ts";
import { isLowest } from "./lowest.ts";

// @rivet-class-resolvers slotsOf

/** Props of plus and minus, those of a button. */
export interface NumberStepperButtonProps extends Omit<ButtonPrimitiveProps, "slot"> {}

/** A `class` that may depend on the state of the button. */
type ButtonClass = string | ((values: ButtonRenderProps) => string);

/** Takes one step down. In a collapsible stepper it shows a bin before the last one goes. */
export const NumberStepperDecrementButton = (props: NumberStepperButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPressStart"]);
  const onPressStart = local.onPressStart;
  const context = useContext(NumberStepperContext);
  /** Our class and the one of the app. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context).decrementButton()) as ButtonClass;
  const isLive = hasLiveProp(local, ["class"]) || hasLiveProp(context, ["size"]);
  const cls = isLive ? (values: ButtonRenderProps) => renderClass(classOf(), values) : classOf();
  /** Shows the display again, then tells the app. */
  const startPress = (event: PressEvent) => {
    endEditingByButton(event.target);
    onPressStart?.(event);
  };
  return (
    <ButtonPrimitive
      data-slot="number-stepper-decrement-button"
      slot="decrement"
      {...(rest as object)}
      class={cls as never}
      onPressStart={startPress}
    >
      {(local.children as Content) ?? <Icon data-slot="number-stepper-decrement-icon" icon={Minus} />}
      {local.children === undefined && context.isCollapsible ? (
        <Icon data-slot="number-stepper-remove-icon" icon={Trash2} />
      ) : null}
    </ButtonPrimitive>
  );
};

/** Takes one step up. In a collapsible stepper it is all that is left at the lowest value. */
export const NumberStepperIncrementButton = (props: NumberStepperButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPressStart"]);
  const onPressStart = local.onPressStart;
  const context = useContext(NumberStepperContext);
  const state = useContext(NumberFieldStateContext);
  const isCollapsible = context.isCollapsible && state;
  /** Our class and the one of the app. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context).incrementButton()) as ButtonClass;
  const isLive = hasLiveProp(local, ["class"]) || hasLiveProp(context, ["size"]);
  const cls = isLive ? (values: ButtonRenderProps) => renderClass(classOf(), values) : classOf();
  /** Shows the display again, then tells the app. */
  const startPress = (event: PressEvent) => {
    endEditingByButton(event.target);
    onPressStart?.(event);
  };
  return (
    <ButtonPrimitive
      data-slot="number-stepper-increment-button"
      slot="increment"
      {...(isCollapsible ? { excludeFromTabOrder: (() => !isLowest(state)) as never } : undefined)}
      {...(rest as object)}
      class={cls as never}
      onPressStart={startPress}
    >
      {(local.children as Content) ?? <Icon data-slot="number-stepper-increment-icon" icon={Plus} />}
    </ButtonPrimitive>
  );
};
