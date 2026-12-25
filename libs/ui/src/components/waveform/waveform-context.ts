// What `Waveform` tells its parts.
import type { AudioShapeReader, VoiceSource } from "@rivetjs/cdk/voice";
import { createContext } from "@rivetjs/reactivity";

import { waveformVariants } from "../../../styles/src/components/waveform/index.ts";

export type WaveformState = "idle" | "listening" | "processing" | "muted" | "playing";

/** Space between the bars. */
export type WaveformSpacing = "default" | "tight";

/** More bars of a recording would touch each other: waveform.css spaces up to this many. */
const MOST_STATIC_BARS = 96;

/** How many bars a waveform gets when nobody says: tight ones need more to cover the same width. */
export const barCountOf = (barCount: number | undefined, spacing: WaveformSpacing | undefined, isLive = false): number => {
  const count = Math.max(1, Math.round(barCount ?? (isLive ? (spacing === "tight" ? 72 : 40) : spacing === "tight" ? 96 : 64)));
  return isLive ? count : Math.min(MOST_STATIC_BARS, count);
};

export interface WaveformContextValue {
  isLive: boolean;
  barCount: number;
  spacing?: WaveformSpacing;
  peaks?: () => readonly number[] | undefined;
  /** The bars come from the file: a flat line while it is read. `undefined`: they were given. */
  reading?: () => "true" | "done" | undefined;
  state?: () => WaveformState;
  voice?: () => VoiceSource | undefined;
  stream?: () => MediaStream | undefined;
}

/** Where the bars are on their way from the file; `undefined` when they were given (`isRead` false). */
export const readingOf = (reader: AudioShapeReader, isRead: boolean): "true" | "done" | undefined =>
  !isRead ? undefined : reader.status() === "ready" || reader.status() === "failed" ? "done" : "true";

export const WaveformContext = createContext<WaveformContextValue>({ isLive: false, barCount: 64 });

export const SLOTS = waveformVariants();
