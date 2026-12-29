import type { AudioShapeReader, VoiceSource } from "@rivetjs/cdk/voice";
import { createContext } from "@rivetjs/reactivity";

import { waveformVariants } from "../../../styles/src/components/waveform/index.ts";

/** What a live waveform shows: how the voice stands now. */
export type WaveformState = "idle" | "listening" | "processing" | "muted" | "playing";

/** How much space is between the bars. */
export type WaveformSpacing = "default" | "tight";

/** Where the bars are on their way from the file. */
export type WaveformReading = "true" | "done" | undefined;

/** Bars of a recording when nobody says how many. More of them would touch each other: waveform.css spaces up to 96. */
const STATIC_BARS: Record<WaveformSpacing, number> = { default: 64, tight: 96 };
const MOST_STATIC_BARS = STATIC_BARS.tight;
/** Bars of a live voice when nobody says how many. */
const LIVE_BARS: Record<WaveformSpacing, number> = { default: 40, tight: 72 };

/** Says how many bars a waveform gets. Tight ones need more to cover the same width. */
export function barCountOf(
  barCount: number | undefined,
  spacing: WaveformSpacing | undefined,
  isLive = false,
): number {
  const usual = isLive ? LIVE_BARS : STATIC_BARS;
  const count = Math.max(1, Math.round(barCount ?? usual[spacing ?? "default"]));
  return isLive ? count : Math.min(MOST_STATIC_BARS, count);
}

/** What a waveform tells its parts. */
export interface WaveformContextValue {
  /** Tells a voice now from a recording. */
  isLive: boolean;
  /** How many bars the server has drawn. */
  barCount: number;
  /** Space between the bars, read once. */
  spacing?: WaveformSpacing;
  /** Loudness of the recording in equal parts, once it is known. */
  peaks?: () => readonly number[] | undefined;
  /** Says how far the file is read, when the bars come from it. A flat line stands there until then. */
  reading?: () => WaveformReading;
  /** What a live waveform shows now. */
  state?: () => WaveformState;
  /** The level that live bars follow. */
  voice?: () => VoiceSource | undefined;
  /** The microphone or call that live bars follow. */
  stream?: () => MediaStream | undefined;
}

/** Says how far the file is read. Nothing when the bars were given (`isRead` is `false`). */
export function readingOf(reader: AudioShapeReader, isRead: boolean): WaveformReading {
  if (!isRead) return undefined;
  const status = reader.status();
  return status === "ready" || status === "failed" ? "done" : "true";
}

export const WaveformContext = createContext<WaveformContextValue>({ isLive: false, barCount: 64 });

export const SLOTS = waveformVariants();
