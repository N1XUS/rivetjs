import type { WaveformRootProps } from "./props.ts";
import { WaveformPlayhead } from "./waveform-static.tsx";
import { WaveformBars, WaveformRoot } from "./waveform.tsx";
import type { WaveformBarsProps } from "./waveform.tsx";

/** Audio as bars: a recording to seek in, or a voice now. */
export const Waveform = Object.assign(WaveformRoot, {
  Root: WaveformRoot,
  Bars: WaveformBars,
  Playhead: WaveformPlayhead,
});

/** The props of the parts by name, such as `Waveform["BarsProps"]`. */
export type Waveform = {
  Props: WaveformRootProps;
  RootProps: WaveformRootProps;
  BarsProps: WaveformBarsProps;
  PlayheadProps: WaveformBarsProps;
};

export { waveformVariants } from "../../../styles/src/components/waveform/index.ts";
export type { WaveformVariants } from "../../../styles/src/components/waveform/index.ts";
export type { WaveformRootProps, WaveformRootProps as WaveformProps } from "./props.ts";
export type { WaveformSpacing, WaveformState } from "./waveform-context.ts";
export { WaveformPlayhead } from "./waveform-static.tsx";
export { WaveformBars, WaveformRoot } from "./waveform.tsx";
export type { WaveformBarsProps, WaveformBarsProps as WaveformPlayheadProps } from "./waveform.tsx";
