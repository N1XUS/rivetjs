import { createScrubber } from "@rivetjs/cdk/audio-player";
import { formatDuration } from "@rivetjs/cdk/voice";
import { untrack, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { audioPlayerVariants } from "../../../styles/src/components/audio-player/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { barCountOf, WaveformContext } from "../waveform/waveform-context.ts";
import type { WaveformSpacing } from "../waveform/waveform-context.ts";
import { WaveformStaticBars, WaveformTrack } from "../waveform/waveform-static.tsx";
import { LookContext, usePlayer } from "./context.ts";
import type { AudioPlayerPartProps } from "./types.ts";

const SLOTS = audioPlayerVariants();

/** Props of the bars, which take every attribute of a `div`. */
export interface AudioPlayerWaveformProps extends Omit<AudioPlayerPartProps, "onChange"> {
  /** Number of bars. Bars that do not fit are hidden evenly. Read once. @default 64, 96 when tight */
  barCount?: number;
  /** Space between the bars. Read once. @default `waveformSpacing` of the player */
  spacing?: WaveformSpacing;
  /** How high the bars are. @default "lg" in a card, "sm" in a compact player */
  size?: "sm" | "md" | "lg";
  /** What the bubble over the pointer says, e.g. the name of the chapter; `null` for none. @default the time */
  tip?: null | ((time: () => number) => Content);
}

/** Bars that show and set the position. Children: `Waveform.Bars`, `Waveform.Playhead`. */
export const AudioPlayerWaveform = (props: AudioPlayerWaveformProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "children",
    "barCount",
    "size",
    "spacing",
    "tip",
    "aria-label",
  ]);
  const player = usePlayer("AudioPlayer.Waveform");
  const look = useContext(LookContext);
  const spacing = local.spacing ?? look.spacing;
  const barCount = barCountOf(local.barCount, spacing);
  const scrubber = createScrubber({
    position: player.position,
    duration: player.duration,
    isDisabled: player.isDisabled,
    onScrub: player.scrub,
    onCommit: player.seek,
    onCancel: () => player.scrub(undefined),
    onTogglePlay: player.toggle,
    onToggleMute: () => player.setMuted(!untrack(player.isMuted)),
  });
  /** Says the time in words: both times, or only the first while the length is unknown. */
  const valueText = (time: number, duration: number): string =>
    duration
      ? look.label("positionOf")(formatDuration(time), formatDuration(duration))
      : formatDuration(time);
  return (
    <Provider
      token={WaveformContext}
      value={{ isLive: false, barCount, spacing, peaks: look.peaks, reading: look.reading }}
    >
      <WaveformTrack
        {...(rest as JSX.IntrinsicElements["div"])}
        scrubber={scrubber}
        time={player.seconds}
        duration={player.duration}
        disabled={player.isDisabled}
        barCount={barCount}
        size={local.size ?? (look.variant === "card" ? "lg" : "sm")}
        spacing={spacing}
        color={look.color()}
        aria-label={local["aria-label"] ?? look.label("position")}
        valueText={valueText}
        tip={local.tip}
        hasPlayerKeys
        class={composeSlotClassName(SLOTS.waveform, local.class)}
      >
        {local.children ?? <WaveformStaticBars />}
      </WaveformTrack>
    </Provider>
  );
};
