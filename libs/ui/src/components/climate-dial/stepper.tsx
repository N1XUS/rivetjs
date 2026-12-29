import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { climateDialVariants } from "../../../styles/src/components/climate-dial/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { PartChildren } from "../../utils/part-props.ts";
import {
  NumberStepperDecrementButton,
  NumberStepperGroup,
  NumberStepperIncrementButton,
  NumberStepperRoot,
} from "../number-stepper/number-stepper.tsx";
import type { NumberStepperButtonProps, NumberStepperRootProps } from "../number-stepper/number-stepper.tsx";
import { useClimate } from "./context.ts";
import type { ClimateDialState } from "./context.ts";
import { ClimateDialText } from "./text.tsx";

const SLOTS = climateDialVariants();

/** The props of a `NumberStepper` that the thermostat sets itself. */
type SetByRoot =
  | "children"
  | "class"
  | "defaultValue"
  | "isDisabled"
  | "maxValue"
  | "minValue"
  | "onChange"
  | "step"
  | "value";

/** Props of `ClimateDial.Stepper`, the row with the two buttons. */
export interface ClimateDialStepperProps extends Omit<NumberStepperRootProps, SetByRoot> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in the row. @default DecrementButton, Text and IncrementButton */
  children?: PartChildren<ClimateDialState>;
}

/** The row below: the words between two buttons. */
export const ClimateDialStepper = (props: ClimateDialStepperProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { change, climate, finish, labels, props: root, range } = useClimate("ClimateDial.Stepper");
  return (
    <NumberStepperRoot
      aria-label={labels().stepper ?? root.label}
      {...(rest as object)}
      class={composeSlotClassName(SLOTS.stepper, local.class)}
      isDisabled={root.isDisabled}
      maxValue={range().max}
      minValue={range().min}
      step={range().step}
      value={climate.wanted()}
      onChange={(next: number) => {
        change(next);
        finish(next);
      }}
    >
      <NumberStepperGroup class={SLOTS.row()}>
        {local.children === undefined ? (
          <>
            <ClimateDialDecrementButton />
            <ClimateDialText />
            <ClimateDialIncrementButton />
          </>
        ) : (
          renderChildren(local.children, climate)
        )}
      </NumberStepperGroup>
    </NumberStepperRoot>
  );
};

/** Props of `ClimateDial.DecrementButton` and `ClimateDial.IncrementButton`. */
export interface ClimateDialButtonProps extends Omit<NumberStepperButtonProps, "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** One step cooler. Inside `Stepper`. */
export const ClimateDialDecrementButton = (props: ClimateDialButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <NumberStepperDecrementButton
      {...(rest as object)}
      class={composeSlotClassName(SLOTS.button, local.class)}
    />
  );
};

/** One step warmer. Inside `Stepper`. */
export const ClimateDialIncrementButton = (props: ClimateDialButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <NumberStepperIncrementButton
      {...(rest as object)}
      class={composeSlotClassName(SLOTS.button, local.class)}
    />
  );
};
