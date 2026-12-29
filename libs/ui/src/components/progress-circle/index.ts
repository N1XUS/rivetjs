// Ported from HeroUI v3.2.6 packages/react/src/components/progress-circle/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import type {
  ProgressCircleCheckProps,
  ProgressCircleFillCircleCircleProps,
  ProgressCircleOutputSpanProps,
  ProgressCircleRootProps,
  ProgressCircleTrackCircleCircleProps,
  ProgressCircleTrackSvgProps,
} from "./progress-circle.tsx";
import {
  ProgressCircleCheck,
  ProgressCircleFillCircle,
  ProgressCircleOutput,
  ProgressCircleRoot,
  ProgressCircleTrack,
  ProgressCircleTrackCircle,
} from "./progress-circle.tsx";

/** A ring that shows how far some work has come, or that it goes on. */
export const ProgressCircle = Object.assign(ProgressCircleRoot, {
  Root: ProgressCircleRoot,
  Track: ProgressCircleTrack,
  TrackCircle: ProgressCircleTrackCircle,
  FillCircle: ProgressCircleFillCircle,
  Check: ProgressCircleCheck,
  Output: ProgressCircleOutput,
});

/** The props of all parts by name, such as `ProgressCircle["OutputProps"]`. */
export type ProgressCircle = {
  Props: ProgressCircleRootProps;
  RootProps: ProgressCircleRootProps;
  TrackProps: ProgressCircleTrackSvgProps;
  TrackCircleProps: ProgressCircleTrackCircleCircleProps;
  FillCircleProps: ProgressCircleFillCircleCircleProps;
  CheckProps: ProgressCircleCheckProps;
  OutputProps: ProgressCircleOutputSpanProps;
};

export {
  ProgressCircleRoot,
  ProgressCircleTrack,
  ProgressCircleTrackCircle,
  ProgressCircleFillCircle,
  ProgressCircleCheck,
  ProgressCircleOutput,
};

export type {
  ProgressCircleRootProps,
  ProgressCircleRootProps as ProgressCircleProps,
  ProgressCircleTrackProps,
  ProgressCircleTrackCircleProps,
  ProgressCircleFillCircleProps,
  ProgressCircleCheckProps,
  ProgressCircleOutputProps,
} from "./progress-circle.tsx";

export { progressCircleVariants } from "../../../styles/src/components/progress-circle/index.ts";

export type { ProgressCircleVariants } from "../../../styles/src/components/progress-circle/index.ts";
