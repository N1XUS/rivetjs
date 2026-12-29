import { VoiceVisualizerBars, VoiceVisualizerRoot } from "./voice-visualizer.tsx";
import type { VoiceVisualizerBarsProps, VoiceVisualizerRootProps } from "./voice-visualizer.tsx";

/** A few bars that show what a voice app does now, and a text that says it to screen readers. */
export const VoiceVisualizer = Object.assign(VoiceVisualizerRoot, {
  Root: VoiceVisualizerRoot,
  Bars: VoiceVisualizerBars,
});

/** The props of the parts by name, such as `VoiceVisualizer["BarsProps"]`. */
export type VoiceVisualizer = {
  Props: VoiceVisualizerRootProps;
  RootProps: VoiceVisualizerRootProps;
  BarsProps: VoiceVisualizerBarsProps;
};

export { VoiceVisualizerBars, VoiceVisualizerRoot } from "./voice-visualizer.tsx";
export type {
  VoiceVisualizerBarsProps,
  VoiceVisualizerRootProps,
  VoiceVisualizerRootProps as VoiceVisualizerProps,
  VoiceVisualizerState,
} from "./voice-visualizer.tsx";

export { voiceVisualizerVariants } from "../../../styles/src/components/voice-visualizer/index.ts";

export type { VoiceVisualizerVariants } from "../../../styles/src/components/voice-visualizer/index.ts";
