import { WaveTransitionContent, WaveTransitionFrom, WaveTransitionRoot, WaveTransitionTo, WaveTransitionTrigger } from "./wave-transition.tsx";
import type { WaveTransitionContentProps, WaveTransitionRootProps, WaveTransitionTriggerProps, WaveTransitionViewProps } from "./wave-transition.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const WaveTransition = Object.assign(WaveTransitionRoot, {
  Root: WaveTransitionRoot,
  Content: WaveTransitionContent,
  From: WaveTransitionFrom,
  To: WaveTransitionTo,
  Trigger: WaveTransitionTrigger,
});

export type WaveTransition = {
  Props: WaveTransitionRootProps;
  RootProps: WaveTransitionRootProps;
  ContentProps: WaveTransitionContentProps;
  FromProps: WaveTransitionViewProps;
  ToProps: WaveTransitionViewProps;
  TriggerProps: WaveTransitionTriggerProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { WaveTransitionRoot, WaveTransitionContent, WaveTransitionFrom, WaveTransitionTo, WaveTransitionTrigger } from "./wave-transition.tsx";
export type {
  WaveTransitionRootProps,
  WaveTransitionRootProps as WaveTransitionProps,
  WaveTransitionContentProps,
  WaveTransitionViewProps,
  WaveTransitionTriggerProps,
} from "./wave-transition.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { waveTransitionVariants } from "../../../styles/src/components/wave-transition/index.ts";

export type { WaveTransitionVariants } from "../../../styles/src/components/wave-transition/index.ts";
