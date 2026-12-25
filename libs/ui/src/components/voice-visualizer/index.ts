import { VoiceVisualizerBars, VoiceVisualizerRoot } from "./voice-visualizer.tsx";
import type { VoiceVisualizerBarsProps, VoiceVisualizerRootProps } from "./voice-visualizer.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const VoiceVisualizer = Object.assign(VoiceVisualizerRoot, {
  Root: VoiceVisualizerRoot,
  Bars: VoiceVisualizerBars,
});

export type VoiceVisualizer = {
  Props: VoiceVisualizerRootProps;
  RootProps: VoiceVisualizerRootProps;
  BarsProps: VoiceVisualizerBarsProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { VoiceVisualizerBars, VoiceVisualizerRoot } from "./voice-visualizer.tsx";
export type {
  VoiceVisualizerBarsProps,
  VoiceVisualizerRootProps,
  VoiceVisualizerRootProps as VoiceVisualizerProps,
  VoiceVisualizerState,
} from "./voice-visualizer.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { voiceVisualizerVariants } from "../../../styles/src/components/voice-visualizer/index.ts";

export type { VoiceVisualizerVariants } from "../../../styles/src/components/voice-visualizer/index.ts";
