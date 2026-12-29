import "../../../out/effect.css";
import "../../../out/voice-orb.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const voiceOrbVariants = tv({
  slots: {
    base: "voice-orb",
    canvas: "effect__canvas voice-orb__canvas",
  },
});

export type VoiceOrbVariants = VariantProps<typeof voiceOrbVariants>;
