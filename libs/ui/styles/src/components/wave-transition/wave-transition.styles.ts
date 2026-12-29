import "../../../out/wave-transition.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const waveTransitionVariants = tv({
  slots: {
    base: "wave-transition",
    content: "wave-transition__content",
    cover: "wave-transition__cover",
    light: "wave-transition__light",
    trigger: "wave-transition__trigger",
    view: "wave-transition__view",
  },
});

export type WaveTransitionVariants = VariantProps<typeof waveTransitionVariants>;
