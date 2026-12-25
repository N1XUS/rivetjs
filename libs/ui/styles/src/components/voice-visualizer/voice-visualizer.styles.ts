import "../../../out/voice-visualizer.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const voiceVisualizerVariants = tv({
  defaultVariants: {
    color: "default",
    size: "md",
    spacing: "default",
  },
  slots: {
    bar: "voice-visualizer__bar",
    bars: "voice-visualizer__bars",
    base: "voice-visualizer",
    status: "voice-visualizer__status",
  },
  variants: {
    color: {
      accent: {base: "voice-visualizer--accent"},
      current: {base: "voice-visualizer--current"},
      default: {base: "voice-visualizer--default"},
    },
    size: {
      lg: {base: "voice-visualizer--lg"},
      md: {base: "voice-visualizer--md"},
      sm: {base: "voice-visualizer--sm"},
    },
    spacing: {
      default: {},
      tight: {base: "voice-visualizer--tight"},
    },
  },
});

export type VoiceVisualizerVariants = VariantProps<typeof voiceVisualizerVariants>;
