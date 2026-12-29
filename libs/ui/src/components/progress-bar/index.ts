// Ported from HeroUI v3.2.6 packages/react/src/components/progress-bar/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import type {
  ProgressBarFillDivProps,
  ProgressBarOutputSpanProps,
  ProgressBarRootProps,
  ProgressBarTrackDivProps,
} from "./progress-bar.tsx";
import { ProgressBarFill, ProgressBarOutput, ProgressBarRoot, ProgressBarTrack } from "./progress-bar.tsx";

/** A bar that shows how far some work has come, or that it goes on. */
export const ProgressBar = Object.assign(ProgressBarRoot, {
  Root: ProgressBarRoot,
  Output: ProgressBarOutput,
  Track: ProgressBarTrack,
  Fill: ProgressBarFill,
});

/** The props of all parts by name, such as `ProgressBar["FillProps"]`. */
export type ProgressBar = {
  Props: ProgressBarRootProps;
  RootProps: ProgressBarRootProps;
  OutputProps: ProgressBarOutputSpanProps;
  TrackProps: ProgressBarTrackDivProps;
  FillProps: ProgressBarFillDivProps;
};

export { ProgressBarRoot, ProgressBarOutput, ProgressBarTrack, ProgressBarFill };

export type {
  ProgressBarRootProps,
  ProgressBarRootProps as ProgressBarProps,
  ProgressBarOutputProps,
  ProgressBarTrackProps,
  ProgressBarFillProps,
} from "./progress-bar.tsx";

export { progressBarVariants } from "../../../styles/src/components/progress-bar/index.ts";

export type { ProgressBarVariants } from "../../../styles/src/components/progress-bar/index.ts";
