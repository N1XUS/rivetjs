// Ported from HeroUI v3.2.6 packages/react/src/components/meter/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import type {
  MeterFillDivProps,
  MeterOutputSpanProps,
  MeterRootProps,
  MeterTrackDivProps,
} from "./meter.tsx";
import { MeterFill, MeterOutput, MeterRoot, MeterTrack } from "./meter.tsx";

/** A bar that shows how much of something there is, such as used storage. */
export const Meter = Object.assign(MeterRoot, {
  Root: MeterRoot,
  Output: MeterOutput,
  Track: MeterTrack,
  Fill: MeterFill,
});

/** The props of all parts by name, such as `Meter["FillProps"]`. */
export type Meter = {
  Props: MeterRootProps;
  RootProps: MeterRootProps;
  OutputProps: MeterOutputSpanProps;
  TrackProps: MeterTrackDivProps;
  FillProps: MeterFillDivProps;
};

export { MeterRoot, MeterOutput, MeterTrack, MeterFill };

export type {
  MeterRootProps,
  MeterRootProps as MeterProps,
  MeterOutputProps,
  MeterTrackProps,
  MeterFillProps,
} from "./meter.tsx";

export { meterVariants } from "../../../styles/src/components/meter/index.ts";

export type { MeterVariants } from "../../../styles/src/components/meter/index.ts";
