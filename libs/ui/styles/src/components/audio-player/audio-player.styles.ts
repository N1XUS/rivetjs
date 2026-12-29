import "../../../out/button.css";
import "../../../out/waveform.css";
import "../../../out/audio-player.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const audioPlayerVariants = tv({
  defaultVariants: {
    variant: "card",
  },
  slots: {
    actions: "audio-player__actions",
    base: "audio-player",
    controls: "audio-player__controls",
    description: "audio-player__description",
    error: "audio-player__error",
    errorDescription: "audio-player__error-description",
    errorIcon: "audio-player__error-icon",
    errorText: "audio-player__error-text",
    errorTitle: "audio-player__error-title",
    extra: "audio-player__extra",
    icon: "audio-player__icon",
    meta: "audio-player__meta",
    playButton: "audio-player__play-button",
    retryButton: "audio-player__retry-button",
    speedButton: "audio-player__speed-button",
    time: "audio-player__time",
    title: "audio-player__title",
    volumeButton: "audio-player__volume-button",
    waveform: "audio-player__waveform",
  },
  variants: {
    variant: {
      card: {base: "audio-player--card"},
      compact: {base: "audio-player--compact"},
    },
  },
});

export type AudioPlayerVariants = VariantProps<typeof audioPlayerVariants>;
