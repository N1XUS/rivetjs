import { drawVoiceBars, followStream, stopVoiceBars, voiceBarAt } from "@rivetjs/cdk/voice";
import type { VoiceBarsState, VoiceInput } from "@rivetjs/cdk/voice";
import { onCleanup, untrack, useContext } from "@rivetjs/reactivity";
import { bindRef, clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { SLOTS, WaveformContext } from "./waveform-context.ts";
import type { WaveformState } from "./waveform-context.ts";

/** What `drawVoiceBars` calls the states. */
const DRAWN: Record<WaveformState, VoiceBarsState> = {
  idle: "idle",
  listening: "listening",
  processing: "thinking",
  muted: "muted",
  playing: "speaking",
};

/** Up to this many bars show the tone now, more show the last seconds (`drawVoiceBars`). */
const TONE_BARS = 8;

/** The bars of a live voice. They rest off screen and when nothing moves. */
export const WaveformLiveBars = (props: ElementProps<"div">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const context = useContext(WaveformContext);
  const count = context.barCount;
  /** Reads the state, which is quiet when nobody says. */
  const state = (): WaveformState => context.state?.() ?? "idle";
  const bars = createRef<HTMLDivElement>();
  let input: VoiceInput | undefined;
  let followed: MediaStream | undefined;
  clientEffect(
    () => {
      const element = bars();
      if (!element) return;
      const stream = context.stream?.();
      if (stream !== followed) {
        input?.stop();
        followed = stream;
        input = stream && followStream(stream);
      }
      drawVoiceBars(element, { state: DRAWN[state()], voice: context.voice?.() ?? input?.read });
    },
    // Idle and muted bars stand still: a change of state starts them.
    { when: untrack(() => state() === "idle" || state() === "muted") ? "interaction" : "visible" },
  );
  onCleanup(() => {
    input?.stop();
    const element = bars();
    if (element) stopVoiceBars(element);
  });
  // The first frame is the picture at rest; a history starts empty.
  const first = untrack(state);
  const isHistory = count > TONE_BARS;
  const isEmpty = isHistory && (first === "listening" || first === "playing");
  const still = isEmpty ? "idle" : DRAWN[first];
  /** Gives the size and the light of a bar in the first frame. */
  const at = (index: number) => {
    const { height, light } = voiceBarAt(still, index, count);
    return { "--bar": String(height), "--bar-light": String(light) };
  };
  return (
    <div
      {...rest}
      ref={(element) => {
        bindRef(element, bars as never);
        bindRef(element, local.ref as never);
      }}
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.bars, local.class)}
      data-layout={isHistory ? "history" : "tone"}
      data-slot="waveform-bars"
      data-state={state()}
    >
      {Array.from({ length: count }, (_, i) => (
        <span class="waveform__bar" style={at(i)} />
      ))}
    </div>
  );
};
