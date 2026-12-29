import {
  WaveTransitionContent,
  WaveTransitionFrom,
  WaveTransitionRoot,
  WaveTransitionTo,
  WaveTransitionTrigger,
} from "./wave-transition.tsx";
import type {
  WaveTransitionContentProps,
  WaveTransitionRootProps,
  WaveTransitionTriggerProps,
  WaveTransitionViewProps,
} from "./wave-transition.tsx";

/**
 * Two views in one box, swapped by a wave that starts where you press. For one important change of the same
 * thing.
 */
export const WaveTransition = Object.assign(WaveTransitionRoot, {
  Root: WaveTransitionRoot,
  Content: WaveTransitionContent,
  From: WaveTransitionFrom,
  To: WaveTransitionTo,
  Trigger: WaveTransitionTrigger,
});

/** The props of the parts by name, such as `WaveTransition["TriggerProps"]`. */
export type WaveTransition = {
  Props: WaveTransitionRootProps;
  RootProps: WaveTransitionRootProps;
  ContentProps: WaveTransitionContentProps;
  FromProps: WaveTransitionViewProps;
  ToProps: WaveTransitionViewProps;
  TriggerProps: WaveTransitionTriggerProps;
};

export {
  WaveTransitionRoot,
  WaveTransitionContent,
  WaveTransitionFrom,
  WaveTransitionTo,
  WaveTransitionTrigger,
} from "./wave-transition.tsx";
export type {
  WaveTransitionRootProps,
  WaveTransitionRootProps as WaveTransitionProps,
  WaveTransitionContentProps,
  WaveTransitionViewProps,
  WaveTransitionTriggerProps,
} from "./wave-transition.tsx";

export { waveTransitionVariants } from "../../../styles/src/components/wave-transition/index.ts";

export type { WaveTransitionVariants } from "../../../styles/src/components/wave-transition/index.ts";
