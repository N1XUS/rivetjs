import type { Signal } from "@rivetjs/reactivity";

/** What the player does right now. `"idle"`: nothing was played yet. */
export type AudioStatus = "idle" | "playing" | "paused" | "ended" | "error";

/** Why a recording cannot be played, for `onError`. */
export interface AudioPlayerError {
  /** `"network"`: the download broke off. `"decode"`: the file is damaged. `"unsupported"`: missing file or unknown format. */
  readonly reason: "network" | "decode" | "unsupported";
  /** What the browser said. For logs, not for people. */
  readonly message: string;
}

/** An option that is given once, or as an accessor that is read each time. */
export type MaybeAccessor<T> = T | (() => T);

/** What `createAudioPlayer` can be told. */
export interface AudioPlayerOptions {
  /** Length in seconds, when you know it. Shown before the file loads, and used for recordings that do not carry their length. */
  duration?: MaybeAccessor<number | undefined>;
  /** Pauses every other player on the page when this one starts. @default true */
  isExclusive?: MaybeAccessor<boolean | undefined>;
  /** Whether nothing can be started or moved. @default false */
  isDisabled?: MaybeAccessor<boolean | undefined>;
  /** Muted (controlled): a value, a Signal or an accessor. */
  isMuted?: boolean | Signal<boolean> | (() => boolean);
  /** Whether the sound is off at the start. @default false */
  defaultMuted?: boolean;
  /** Called when the sound goes off or on. */
  onMuteChange?: (isMuted: boolean) => void;
  /** Speed (controlled): a value, a Signal or an accessor. The pitch stays the same. */
  playbackRate?: number | Signal<number> | (() => number);
  /** Speed at the start, when you do not control it. @default 1 */
  defaultPlaybackRate?: number;
  /** Called with the new speed when it changes. */
  onPlaybackRateChange?: (rate: number) => void;
  /** Called when the sound starts or stops. */
  onPlayingChange?: (isPlaying: boolean) => void;
  /** Called when the recording has played to its end. */
  onEnded?: () => void;
  /** Called when the file cannot be loaded or played. */
  onError?: (error: AudioPlayerError) => void;
  /** Title, artist and artwork for the lock screen and media keys. */
  mediaMetadata?: MaybeAccessor<MediaMetadataInit | undefined>;
}

/** One player: its state, and what can be done with it. */
export interface AudioPlayer {
  /** Connects the `<audio>` element: give this to its `ref`. */
  ref(audio: HTMLAudioElement): void;
  /** The element that plays, once it is in the page. */
  audio(): HTMLAudioElement | undefined;
  /** What the player does right now. Tracked. */
  status(): AudioStatus;
  /** Tracked: the sound waits for data for longer than a moment. */
  isBuffering(): boolean;
  /** Tracked: the current time in whole seconds. */
  seconds(): number;
  /** Tracked: the length in seconds, 0 while unknown. */
  duration(): number;
  /** Whether the sound is off. Tracked. */
  isMuted(): boolean;
  /** Speed of the sound, 1 as recorded. Tracked. */
  playbackRate(): number;
  /** Whether nothing can be started or moved. Tracked. */
  isDisabled(): boolean;
  /** Tracked: how many times loading failed. */
  failures(): number;
  /** The exact time now, or the time under the pointer while scrubbing. Not tracked. */
  position(): number;
  /** Starts the sound, or goes on after a pause. */
  play(): void;
  /** Stops the sound and stays where it is. */
  pause(): void;
  /** Pauses while it plays, and plays otherwise. */
  toggle(): void;
  /** Goes to a time in seconds, within the recording. */
  seek(time: number): void;
  /** Shows a time without moving the sound; `undefined` goes back. `seek` ends it. */
  scrub(time: number | undefined): void;
  /** Turns the sound off or on. */
  setMuted(isMuted: boolean): void;
  /** Changes the speed, 1 as recorded. */
  setPlaybackRate(rate: number): void;
  /** Loads the file again after an error and goes on where it stopped. */
  retry(): void;
  /** Runs `fn` with the time on every frame while it plays, and after a seek. Returns a function that ends it. */
  watch(fn: (time: number) => void): () => void;
}
