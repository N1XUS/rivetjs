import { NumberField as NumberFieldPrimitive } from "@rivetjs/cdk/number-field";
import type {
  NumberFieldProps as NumberFieldPrimitiveProps,
  NumberFieldRenderProps,
} from "@rivetjs/cdk/number-field";
import { untrack } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { NumberStepperVariants } from "../../../styles/src/components/number-stepper/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";
import { NumberStepperDecrementButton, NumberStepperIncrementButton } from "./buttons.tsx";
import { NumberStepperContext, slotsFor } from "./context.ts";
import type { NumberStepperContextValue } from "./context.ts";
import { NumberStepperGroup } from "./group.tsx";
import { MOTION, motionOf } from "./hold-motion.ts";
import { NumberStepperValue } from "./value.tsx";

// `climate-dial` and `watering-zones` take the parts from this file.
export { NumberStepperDecrementButton, NumberStepperGroup, NumberStepperIncrementButton, NumberStepperValue };
export type { NumberStepperButtonProps } from "./buttons.tsx";
export type { NumberFieldRenderProps as NumberStepperRenderProps };

// @rivet-class-resolvers slotsFor

/** What an app passes to `NumberStepper`: its look, and all that a number field takes. */
export interface NumberStepperRootProps
  extends Omit<NumberFieldPrimitiveProps, "motion">, NumberStepperVariants {
  /**
   * Digits roll on a step, and a held button counts on with the number above the finger. `false`: plain
   * steps. Read once at mount.
   * @default true
   */
  isAnimated?: boolean;
  /**
   * For things that are not there at zero, such as goods in a cart: at `minValue` (`0` unless given) only the
   * plus button is left, one step above it minus shows a bin. A held minus stops before it takes the thing
   * away. Read once at mount.
   * @default false
   */
  isCollapsible?: boolean;
}

/** A small number between a minus and a plus button. Without children it is made of all three parts. */
export const NumberStepperRoot = (props: NumberStepperRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated", "isCollapsible", "size"]);
  portalTheme();
  const isAnimated = local.isAnimated !== false;
  const isCollapsible = local.isCollapsible === true;
  /** The value at which nothing is there, which a held minus does not reach. */
  const lowest = (): number => {
    const given = rest.minValue as number | (() => number | undefined) | undefined;
    return (typeof given === "function" ? given() : given) ?? 0;
  };
  const motion = isCollapsible ? motionOf(() => untrack(lowest)) : MOTION;
  const context: NumberStepperContextValue = hasLiveProp(local, ["size"])
    ? {
        isAnimated,
        isCollapsible,
        /** Read by the parts when asked, so a live prop changes them in place. */
        get size() {
          return local.size;
        },
      }
    : { isAnimated, isCollapsible, size: local.size };
  /** Our class and the one of the app. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsFor(local.size).base()) as
      string | ((values: NumberFieldRenderProps) => string);
  const cls = hasLiveProp(local, ["class", "size"])
    ? (values: NumberFieldRenderProps) => renderClass(classOf(), values)
    : classOf();
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <NumberFieldPrimitive
      data-animated={isAnimated ? "true" : undefined}
      data-slot="number-stepper"
      minValue={isCollapsible ? 0 : undefined}
      {...(rest as object)}
      class={cls as never}
      motion={isAnimated ? motion : undefined}
    >
      {local.children === undefined ? (
        <NumberStepperGroup>
          <NumberStepperDecrementButton />
          <NumberStepperValue />
          <NumberStepperIncrementButton />
        </NumberStepperGroup>
      ) : (
        (local.children as Content)
      )}
    </NumberFieldPrimitive>
  );
  return (
    <Provider token={NumberStepperContext} value={context}>
      {content()}
    </Provider>
  );
};
