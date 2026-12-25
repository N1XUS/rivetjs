// `@rivetjs/ui/cell-slider`: a slider that is a whole cell (see `cell-slider.tsx`).
import { CellSliderFill, CellSliderIcon, CellSliderLabel, CellSliderOutput, CellSliderRoot, CellSliderThumb, CellSliderTrack } from "./cell-slider.tsx";
import type {
  CellSliderFillProps,
  CellSliderIconProps,
  CellSliderLabelProps,
  CellSliderOutputProps,
  CellSliderRootProps,
  CellSliderThumbProps,
  CellSliderTrackProps,
} from "./cell-slider.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const CellSlider = Object.assign(CellSliderRoot, {
  Root: CellSliderRoot,
  Icon: CellSliderIcon,
  Label: CellSliderLabel,
  Output: CellSliderOutput,
  Track: CellSliderTrack,
  Fill: CellSliderFill,
  Thumb: CellSliderThumb,
});

export type CellSlider = {
  Props: CellSliderRootProps;
  RootProps: CellSliderRootProps;
  IconProps: CellSliderIconProps;
  LabelProps: CellSliderLabelProps;
  OutputProps: CellSliderOutputProps;
  TrackProps: CellSliderTrackProps;
  FillProps: CellSliderFillProps;
  ThumbProps: CellSliderThumbProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export {
  CellSliderRoot,
  CellSliderIcon,
  CellSliderLabel,
  CellSliderOutput,
  CellSliderTrack,
  CellSliderFill,
  CellSliderThumb,
  CellSliderContext,
} from "./cell-slider.tsx";
export type {
  CellSliderRootProps,
  CellSliderRootProps as CellSliderProps,
  CellSliderIconProps,
  CellSliderLabelProps,
  CellSliderOutputProps,
  CellSliderTrackProps,
  CellSliderFillProps,
  CellSliderThumbProps,
  CellSliderRenderProps,
} from "./cell-slider.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { cellSliderVariants } from "../../../styles/src/components/cell-slider/index.ts";

export type { CellSliderVariants } from "../../../styles/src/components/cell-slider/index.ts";
