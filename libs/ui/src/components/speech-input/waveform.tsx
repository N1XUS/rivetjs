import { isSpeechActive, speechVoice } from "@rivetjs/cdk/speech-input";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { WaveformRoot } from "../waveform/waveform.tsx";
import type { WaveformRootProps } from "../waveform/waveform.tsx";
import { hiddenUnless, slotsFor, useSpeech } from "./context.ts";
import type { SpeechInputContextValue } from "./context.ts";

/** Props of the level, which takes every other prop of `Waveform`. */
export interface SpeechInputWaveformProps extends Omit<
  WaveformRootProps,
  "variant" | "voice" | "state" | "class"
> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Bars that follow the voice. They come with the first dictation: before it there is nothing to draw. */
export const SpeechInputWaveform = (props: SpeechInputWaveformProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useSpeech("SpeechInput.Waveform");
  let wasUsed = false;
  /** Stays after the first dictation: it leaves with a fade, and the next dictation finds it ready. */
  const isUsed = (): boolean => (wasUsed ||= isSpeechActive(context.controls.status()));
  return <>{isUsed() ? <LevelBars {...rest} context={context} class={local.class} /> : null}</>;
};

/** Props of the bars, with what they follow. */
interface LevelBarsProps extends SpeechInputWaveformProps {
  /** What the root shares. The bars are drawn later, and it does not change. */
  context: SpeechInputContextValue;
}

/** The bars themselves, still while nothing is recorded. */
const LevelBars = (props: LevelBarsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["context", "class"]);
  const { controls, spacing, state, variant } = local.context;
  /** Tells whether there is a voice to follow. */
  const isRecording = (): boolean => controls.status() === "recording";
  return (
    <WaveformRoot
      spacing={spacing}
      {...rest}
      aria-hidden="true"
      class={composeSlotClassName(slotsFor(variant).waveform, local.class)}
      data-hidden={hiddenUnless(isRecording())}
      variant="live"
      voice={speechVoice(state)}
      state={isRecording() ? "listening" : "idle"}
    />
  );
};
