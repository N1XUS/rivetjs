import "../../../out/button.css";
import "../../../out/waveform.css";
import "../../../out/speech-input.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const speechInputVariants = tv({
  defaultVariants: {
    variant: "capsule",
  },
  slots: {
    bar: "speech-input__bar",
    base: "speech-input",
    cancelButton: "speech-input__cancel-button",
    confirmButton: "speech-input__confirm-button",
    icons: "speech-input__icons",
    label: "speech-input__label",
    retryButton: "speech-input__retry-button",
    timer: "speech-input__timer",
    trigger: "speech-input__trigger",
    waveform: "speech-input__waveform",
  },
  variants: {
    variant: {
      capsule: {base: "speech-input--capsule"},
      composer: {base: "speech-input--composer"},
    },
  },
});

export type SpeechInputVariants = VariantProps<typeof speechInputVariants>;
