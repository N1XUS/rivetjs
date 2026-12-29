import { AudioPlayerContext } from "@rivetjs/cdk/audio-player";
import type { AudioPlayer } from "@rivetjs/cdk/audio-player";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { WaveformSpacing } from "../waveform/waveform-context.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { AudioPlayerLabels } from "./labels.ts";

/** Looks up a text: the one of the app, or ours. */
type LabelOf = <K extends keyof AudioPlayerLabels>(key: K) => AudioPlayerLabels[K];

/** What the root tells its parts beside the player: how it looks, and its words. */
export interface AudioPlayerLook {
  /** A card with all controls, or a pill for chats and lists. */
  variant: "card" | "compact";
  /** Colour of the played part. */
  color: () => "accent" | "default" | "current";
  /** Loudness of the recording in equal parts, once it is known. */
  peaks: () => readonly number[] | undefined;
  /** Whether the bars are still read from the file; `undefined` when the app gave them. */
  reading: () => "true" | "done" | undefined;
  /** Space between the bars, as the app wants it. */
  spacing?: WaveformSpacing;
  /** Looks up a text: the one of the app, or ours. */
  label: LabelOf;
}

/** The parts also work without our root, inside the player of the cdk: then they look like this. */
export const LookContext = createContext<AudioPlayerLook>({
  variant: "card",
  color: () => "accent",
  peaks: () => undefined,
  reading: () => undefined,
  label: (key) => DEFAULT_LABELS[key],
});

/** Gives a part its player, and names the part when there is none. */
export const usePlayer = (part: string): AudioPlayer => {
  const player = useContext(AudioPlayerContext);
  if (!player) throw new Error(`${part} outside AudioPlayer`);
  return player;
};

/** The player around a component of yours: what it plays, and `play`, `seek`, `setMuted`, `retry`, … */
export const useAudioPlayer = (): AudioPlayer => usePlayer("useAudioPlayer");
