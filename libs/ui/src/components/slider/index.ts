// Ported from HeroUI v3.2.6 packages/react/src/components/slider/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { SliderMark, SliderMarks, SliderSteps } from "./indicators.tsx";
import type { SliderMarkProps, SliderMarksProps, SliderStepsProps } from "./indicators.tsx";
import { SliderFill, SliderOutput, SliderRoot, SliderThumb, SliderTrack } from "./slider.tsx";
import type {
  SliderFillProps,
  SliderOutputProps,
  SliderRootProps,
  SliderThumbProps,
  SliderTrackProps,
} from "./slider.tsx";

/** A value chosen on a track, or a range between two thumbs. */
export const Slider = Object.assign(SliderRoot, {
  Root: SliderRoot,
  Output: SliderOutput,
  Track: SliderTrack,
  Fill: SliderFill,
  Thumb: SliderThumb,
  Steps: SliderSteps,
  Marks: SliderMarks,
  Mark: SliderMark,
});

/** The props of all parts by name, such as `Slider["TrackProps"]`. */
export type Slider = {
  Props: SliderRootProps;
  RootProps: SliderRootProps;
  OutputProps: SliderOutputProps;
  TrackProps: SliderTrackProps;
  FillProps: SliderFillProps;
  ThumbProps: SliderThumbProps;
  StepsProps: SliderStepsProps;
  MarksProps: SliderMarksProps;
  MarkProps: SliderMarkProps;
};

export {
  SliderRoot,
  SliderOutput,
  SliderTrack,
  SliderFill,
  SliderThumb,
  SliderSteps,
  SliderMarks,
  SliderMark,
};

export type { SliderMarkProps, SliderMarksProps, SliderStepsProps } from "./indicators.tsx";
export type {
  SliderRootProps,
  SliderRootProps as SliderProps,
  SliderOutputProps,
  SliderTrackProps,
  SliderFillProps,
  SliderThumbProps,
  SliderRenderProps,
  SliderTrackRenderProps,
  SliderFillRenderProps,
  SliderThumbRenderProps,
  SliderState,
} from "./slider.tsx";

export { sliderVariants } from "../../../styles/src/components/slider/index.ts";

export type { SliderVariants } from "../../../styles/src/components/slider/index.ts";
