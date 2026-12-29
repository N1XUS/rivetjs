import "../../../out/waveform.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const waveformVariants = tv({
  defaultVariants: {
    color: "accent",
    size: "md",
    spacing: "default",
  },
  slots: {
    bar: "waveform__bar",
    bars: "waveform__bars",
    base: "waveform",
    input: "waveform__input",
    playhead: "waveform__playhead",
    tip: "waveform__tip",
  },
  variants: {
    color: {
      accent: {base: "waveform--accent"},
      current: {base: "waveform--current"},
      default: {base: "waveform--default"},
    },
    size: {
      lg: {base: "waveform--lg"},
      md: {base: "waveform--md"},
      sm: {base: "waveform--sm"},
    },
    spacing: {
      default: {},
      tight: {base: "waveform--tight"},
    },
  },
});

export type WaveformVariants = VariantProps<typeof waveformVariants>;
