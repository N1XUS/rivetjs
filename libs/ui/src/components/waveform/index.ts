import { WaveformBars, WaveformPlayhead, WaveformRoot } from "./waveform.tsx";
import type { WaveformBarsProps, WaveformPlayheadProps, WaveformRootProps } from "./waveform.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const Waveform = Object.assign(WaveformRoot, {
  Root: WaveformRoot,
  Bars: WaveformBars,
  Playhead: WaveformPlayhead,
});

export type Waveform = {
  Props: WaveformRootProps;
  RootProps: WaveformRootProps;
  BarsProps: WaveformBarsProps;
  PlayheadProps: WaveformPlayheadProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { WaveformBars, WaveformPlayhead, WaveformRoot } from "./waveform.tsx";
export type {
  WaveformBarsProps,
  WaveformPlayheadProps,
  WaveformRootProps,
  WaveformRootProps as WaveformProps,
  WaveformSpacing,
  WaveformState,
} from "./waveform.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { waveformVariants } from "../../../styles/src/components/waveform/index.ts";

export type { WaveformVariants } from "../../../styles/src/components/waveform/index.ts";
