import { Group as GroupPrimitive } from "@rivetjs/cdk/group";
import type { GroupProps as GroupPrimitiveProps, GroupRenderProps } from "@rivetjs/cdk/group";
import { NumberFieldStateContext } from "@rivetjs/cdk/number-field";
import { useContext } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { NumberStepperContext, slotsOf } from "./context.ts";
import { keepFocus } from "./keep-focus.ts";
import { isLast, isLowest } from "./lowest.ts";

// @rivet-class-resolvers slotsOf

/** Props of the pill around buttons and number. */
export interface NumberStepperGroupProps extends GroupPrimitiveProps {}

/** The pill with the buttons and the number. It draws itself together to the plus button when it may. */
export const NumberStepperGroup = (props: NumberStepperGroupProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(NumberStepperContext);
  const state = useContext(NumberFieldStateContext);
  const isCollapsible = context.isCollapsible && state;
  const track = createRef<HTMLSpanElement>();
  /** Our class and the one of the app. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context).group()) as
      string | ((values: GroupRenderProps) => string);
  const isLive = hasLiveProp(local, ["class"]) || hasLiveProp(context, ["size"]);
  const cls = isLive ? (values: GroupRenderProps) => renderClass(classOf(), values) : classOf();
  if (isCollapsible)
    clientEffect(
      () => {
        if (isLowest(state)) keepFocus(track()?.parentElement);
      },
      { when: "interaction" },
    );
  return (
    <GroupPrimitive
      data-collapsible={isCollapsible ? "true" : undefined}
      data-collapsed={isCollapsible && isLowest(state) ? "true" : undefined}
      data-last={isCollapsible && isLast(state) ? "true" : undefined}
      data-slot="number-stepper-group"
      {...(rest as object)}
      class={cls as never}
    >
      {isCollapsible ? (
        <span
          ref={track}
          aria-hidden="true"
          class={slotsOf(context).track()}
          data-slot="number-stepper-track"
        >
          <span />
        </span>
      ) : null}
      {local.children as Content}
    </GroupPrimitive>
  );
};
