import { createAudioShape } from "@rivetjs/cdk/voice";
import { clientEffect, Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { splitLive } from "../../utils/live.tsx";
import { createPosition } from "./position.ts";
import type { WaveformRootProps } from "./props.ts";
import { barCountOf, readingOf, WaveformContext } from "./waveform-context.ts";
import { WaveformStaticBars, WaveformTrack } from "./waveform-static.tsx";

/** A recording: its bars are a slider. No script runs before the first use, unless the bars come from the file. */
export const WaveformStatic = (props: WaveformRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "variant",
    "size",
    "color",
    "barCount",
    "spacing",
    "peaks",
    "src",
    "duration",
    "value",
    "defaultValue",
    "onChange",
    "onChangeEnd",
    "valueText",
    "tip",
    "isDisabled",
    "class",
    "children",
    "aria-label",
  ]);
  const audio = createAudioShape({ source: () => (local.peaks ? undefined : local.src) });
  // A waveform that never had a file starts nothing.
  if ("src" in props) clientEffect(audio.load, { when: "visible" });
  /** Length in seconds, 0 while nobody knows it. */
  const duration = (): number => local.duration ?? audio.shape()?.duration ?? 0;
  /** Tells whether the position is only shown. */
  const isDisabled = (): boolean => local.isDisabled === true;
  const { time, scrubber } = createPosition(local, { duration, isDisabled });
  const barCount = barCountOf(local.barCount, local.spacing);
  /** Draws the slider. Called inside the provider, where the bars can read the context. */
  const body = () => (
    <WaveformTrack
      {...(rest as JSX.IntrinsicElements["div"])}
      scrubber={scrubber}
      time={time}
      duration={duration}
      progress={() => (duration() ? Math.min(1, time() / duration()) : 0)}
      disabled={isDisabled}
      barCount={barCount}
      size={local.size}
      spacing={local.spacing}
      color={local.color}
      valueText={local.valueText}
      tip={local.tip}
      class={local.class}
      aria-label={local["aria-label"]}
    >
      {local.children ?? <WaveformStaticBars />}
    </WaveformTrack>
  );
  return (
    <Provider
      token={WaveformContext}
      value={{
        isLive: false,
        barCount,
        spacing: local.spacing,
        peaks: () => local.peaks ?? audio.shape()?.peaks,
        reading: () => readingOf(audio, !local.peaks && !!local.src),
      }}
    >
      {body()}
    </Provider>
  );
};
