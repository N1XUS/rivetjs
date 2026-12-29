import { EffortSliderRoot } from "./root.tsx";
import type { EffortSliderRootProps } from "./root.tsx";
import { EffortSliderThumb, EffortSliderTrack } from "./track.tsx";
import type { EffortSliderThumbProps, EffortSliderTrackProps } from "./track.tsx";
import {
  EffortSliderBadge,
  EffortSliderHeader,
  EffortSliderHint,
  EffortSliderLabel,
  EffortSliderValue,
} from "./words.tsx";
import type { EffortSliderBadgeProps, EffortSliderHeaderProps, EffortSliderTextProps } from "./words.tsx";

/** How hard a model should think: a slider with named levels. */
export const EffortSlider = Object.assign(EffortSliderRoot, {
  Root: EffortSliderRoot,
  Header: EffortSliderHeader,
  Label: EffortSliderLabel,
  Value: EffortSliderValue,
  Badge: EffortSliderBadge,
  Track: EffortSliderTrack,
  Thumb: EffortSliderThumb,
  Hint: EffortSliderHint,
});

/** The props of all parts by name, such as `EffortSlider["RootProps"]`. */
export type EffortSlider = {
  Props: EffortSliderRootProps;
  RootProps: EffortSliderRootProps;
  HeaderProps: EffortSliderHeaderProps;
  ValueProps: EffortSliderTextProps;
  BadgeProps: EffortSliderBadgeProps;
  TrackProps: EffortSliderTrackProps;
  ThumbProps: EffortSliderThumbProps;
  HintProps: EffortSliderTextProps;
};

export { effortSliderVariants } from "../../../styles/src/components/effort-slider/index.ts";
export type { EffortSliderVariants } from "../../../styles/src/components/effort-slider/index.ts";
export { useEffortSlider } from "./context.ts";
export type { EffortSliderState } from "./context.ts";
export { EFFORT_LEVELS } from "./levels.ts";
export type { EffortLevel, EffortTone } from "./levels.ts";
export * from "./root.tsx";
export type { EffortSliderRootProps as EffortSliderProps } from "./root.tsx";
export * from "./track.tsx";
export * from "./words.tsx";
