import { RulerSliderRoot } from "./ruler-slider.tsx";
import type { RulerSliderRootProps } from "./ruler-slider.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const RulerSlider = Object.assign(RulerSliderRoot, {
  Root: RulerSliderRoot,
});

export type RulerSlider = {
  Props: RulerSliderRootProps;
  RootProps: RulerSliderRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { RulerSliderRoot } from "./ruler-slider.tsx";
export type { RulerSliderRootProps, RulerSliderRootProps as RulerSliderProps } from "./ruler-slider.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { rulerSliderVariants } from "../../../styles/src/components/ruler-slider/index.ts";

export type { RulerSliderVariants } from "../../../styles/src/components/ruler-slider/index.ts";
