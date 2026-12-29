import { CellSliderRoot } from "./cell-slider.tsx";
import type { CellSliderRootProps } from "./cell-slider.tsx";
import {
  CellSliderFill,
  CellSliderIcon,
  CellSliderLabel,
  CellSliderOutput,
  CellSliderThumb,
  CellSliderTrack,
} from "./parts.tsx";
import type {
  CellSliderFillProps,
  CellSliderIconProps,
  CellSliderLabelProps,
  CellSliderOutputProps,
  CellSliderThumbProps,
  CellSliderTrackProps,
} from "./parts.tsx";

/** A slider that is a whole cell of a list, or a tile: press or pull it anywhere. */
export const CellSlider = Object.assign(CellSliderRoot, {
  Root: CellSliderRoot,
  Icon: CellSliderIcon,
  Label: CellSliderLabel,
  Output: CellSliderOutput,
  Track: CellSliderTrack,
  Fill: CellSliderFill,
  Thumb: CellSliderThumb,
});

/** The props of all parts by name, such as `CellSlider["TrackProps"]`. */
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

export {
  CellSliderRoot,
  CellSliderIcon,
  CellSliderLabel,
  CellSliderOutput,
  CellSliderTrack,
  CellSliderFill,
  CellSliderThumb,
};
export { CellSliderContext } from "./context.ts";
export type {
  CellSliderIconProps,
  CellSliderLabelProps,
  CellSliderOutputProps,
  CellSliderTrackProps,
  CellSliderFillProps,
  CellSliderThumbProps,
} from "./parts.tsx";
export type {
  CellSliderRootProps,
  CellSliderRootProps as CellSliderProps,
  CellSliderRenderProps,
} from "./cell-slider.tsx";

export { cellSliderVariants } from "../../../styles/src/components/cell-slider/index.ts";

export type { CellSliderVariants } from "../../../styles/src/components/cell-slider/index.ts";
