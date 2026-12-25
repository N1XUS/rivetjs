import { VoiceOrbRoot } from "./voice-orb.tsx";
import type { VoiceOrbRootProps } from "./voice-orb.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const VoiceOrb = Object.assign(VoiceOrbRoot, {
  Root: VoiceOrbRoot,
});

export type VoiceOrb = {
  Props: VoiceOrbRootProps;
  RootProps: VoiceOrbRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { VoiceOrbRoot } from "./voice-orb.tsx";
export type { OrbShape, VoiceOrbRootProps, VoiceOrbRootProps as VoiceOrbProps } from "./voice-orb.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { voiceOrbVariants } from "../../../styles/src/components/voice-orb/index.ts";

export type { VoiceOrbVariants } from "../../../styles/src/components/voice-orb/index.ts";
