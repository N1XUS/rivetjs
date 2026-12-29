import { RulerSliderRoot } from "./ruler-slider.tsx";
import type { RulerSliderRootProps } from "./ruler-slider.tsx";
import { RulerSliderScale } from "./scale.tsx";
import type { RulerSliderScaleProps } from "./scale.tsx";
import { RulerSliderNumber, RulerSliderUnit, RulerSliderValue } from "./value.tsx";
import type { RulerSliderNumberProps, RulerSliderUnitProps, RulerSliderValueProps } from "./value.tsx";

/** A ruler to flick under a needle, with a number geared to it. */
export const RulerSlider = Object.assign(RulerSliderRoot, {
  Root: RulerSliderRoot,
  Value: RulerSliderValue,
  Number: RulerSliderNumber,
  Unit: RulerSliderUnit,
  Scale: RulerSliderScale,
});

/** The props of each part by name, such as `RulerSlider["ScaleProps"]`. */
export type RulerSlider = {
  Props: RulerSliderRootProps;
  RootProps: RulerSliderRootProps;
  ValueProps: RulerSliderValueProps;
  NumberProps: RulerSliderNumberProps;
  UnitProps: RulerSliderUnitProps;
  ScaleProps: RulerSliderScaleProps;
};

export { rulerSliderVariants } from "../../../styles/src/components/ruler-slider/index.ts";
export type { RulerSliderVariants } from "../../../styles/src/components/ruler-slider/index.ts";
export { useRulerSlider } from "./context.ts";
export type { RulerSliderState } from "./context.ts";
export { RulerSliderRoot } from "./ruler-slider.tsx";
export type { RulerSliderRootProps, RulerSliderRootProps as RulerSliderProps } from "./ruler-slider.tsx";
export { RulerSliderScale } from "./scale.tsx";
export type { RulerSliderScaleProps } from "./scale.tsx";
export type { RulerSliderMark } from "./tape.tsx";
export { RulerSliderNumber, RulerSliderUnit, RulerSliderValue } from "./value.tsx";
export type { RulerSliderNumberProps, RulerSliderUnitProps, RulerSliderValueProps } from "./value.tsx";
