import type { AudioPlayer } from "@rivetjs/cdk/audio-player";
import { createAudioShape } from "@rivetjs/cdk/voice";
import { untrack } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";

import { readingOf } from "../waveform/waveform-context.ts";
import type { AudioPlayerLook } from "./context.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { AudioPlayerRootProps } from "./root.tsx";

/** Works out what the parts need beside the player. Bars that the app does not give are read from the file. */
export function createLook(props: AudioPlayerRootProps, player: AudioPlayer): AudioPlayerLook {
  /** With `preload="none"` nothing is loaded that nobody asked for. */
  const isWaitingForUse = (): boolean => props.preload === "none" && player.status() === "idle";
  const shape = createAudioShape({
    source: () => (props.peaks || isWaitingForUse() ? undefined : props.src),
    crossOrigin: () => props.crossOrigin,
  });
  if (!untrack(() => props.peaks)) {
    const isOnUse = untrack(() => props.preload) === "none";
    clientEffect(shape.load, { when: isOnUse ? "interaction" : "visible" });
  }
  const look: AudioPlayerLook = {
    variant: props.variant ?? "card",
    color: () => props.color ?? "accent",
    peaks: () => props.peaks ?? shape.shape()?.peaks,
    reading: () => readingOf(shape, !props.peaks && !!props.src && !isWaitingForUse()),
    spacing: props.waveformSpacing,
    label: (key) => props.labels?.[key] ?? DEFAULT_LABELS[key],
  };
  return look;
}
