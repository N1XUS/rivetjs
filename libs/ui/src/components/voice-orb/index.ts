import { VoiceOrbRoot } from "./voice-orb.tsx";
import type { VoiceOrbRootProps } from "./voice-orb.tsx";

/** The round face of a voice call, which moves with the voice. */
export const VoiceOrb = Object.assign(VoiceOrbRoot, {
  Root: VoiceOrbRoot,
});

/** The props by name, such as `VoiceOrb["RootProps"]`. */
export type VoiceOrb = {
  Props: VoiceOrbRootProps;
  RootProps: VoiceOrbRootProps;
};

export { VoiceOrbRoot };
export type { OrbShape, VoiceOrbRootProps, VoiceOrbRootProps as VoiceOrbProps } from "./voice-orb.tsx";

export { voiceOrbVariants } from "../../../styles/src/components/voice-orb/index.ts";

export type { VoiceOrbVariants } from "../../../styles/src/components/voice-orb/index.ts";
