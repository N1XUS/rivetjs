import { signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import { controllable } from "../interactions/controllable.ts";
import type { ControlledState } from "../interactions/controllable.ts";
import { createBuffering } from "./buffering.ts";
import type { Buffering } from "./buffering.ts";
import { createPosition } from "./position.ts";
import type { Position } from "./position.ts";
import type { AudioPlayerError, AudioPlayerOptions, AudioStatus, MaybeAccessor } from "./types.ts";

/** The state of one player, which its modules share. */
export interface Playback {
  /** What the app told the player, with its handlers. */
  readonly options: AudioPlayerOptions;
  /** The `<audio>` element, while it is in the page. */
  element: HTMLAudioElement | undefined;
  /** Address of the file that a retry loads, `undefined` while there is no retry. */
  retriedFile: string | undefined;
  /** What the player does right now. Change it with `setStatus`. */
  readonly status: Signal<AudioStatus>;
  /** How many times in a row the file has failed. */
  readonly failures: Signal<number>;
  /** Length that the file reports, 0 while it does not. */
  readonly fileLength: Signal<number>;
  /** Whether the sound is off, held by the app or by us. */
  readonly muted: ControlledState<boolean>;
  /** Speed of the sound, held by the app or by us. */
  readonly rate: ControlledState<number>;
  /** Whether the sound waits for data. */
  readonly buffering: Buffering;
  /** The time that is shown. */
  readonly position: Position;
  /** Length in seconds: of the file, else as the app knows it, else 0. */
  duration: () => number;
  /** Whether nothing can be started or moved. */
  isDisabled: () => boolean;
}

/** Players that make a sound now. */
const sounding = new Set<Playback>();

/** Reads an option that may be an accessor. */
export const read = <T>(value: MaybeAccessor<T>): T =>
  typeof value === "function" ? (value as () => T)() : value;

/** Creates the state of one player. */
export function createPlayback(options: AudioPlayerOptions): Playback {
  const fileLength = signal(0);
  /** Reads the length from the file, else as the app knows it. */
  const duration = (): number => fileLength() || read(options.duration) || 0;
  const { defaultMuted = false, defaultPlaybackRate = 1, onMuteChange, onPlaybackRateChange } = options;
  const playback: Playback = {
    options,
    element: undefined,
    retriedFile: undefined,
    status: signal<AudioStatus>("idle"),
    failures: signal(0),
    fileLength,
    muted: controllable<boolean>(options.isMuted, defaultMuted, onMuteChange),
    rate: controllable<number>(options.playbackRate, defaultPlaybackRate, onPlaybackRateChange),
    buffering: createBuffering(),
    position: createPosition({ audio: () => playback.element, duration }),
    duration,
    isDisabled: () => read(options.isDisabled) === true,
  };
  return playback;
}

/** Changes what the player does, and starts or stops what goes with it. */
export function setStatus(playback: Playback, next: AudioStatus): void {
  const { options, position, status } = playback;
  const last = untrack(status);
  if (last === next) return;
  status.set(next);
  const isPlaying = next === "playing";
  if (isPlaying) sounding.add(playback);
  else sounding.delete(playback);
  position.setRunning(isPlaying);
  if (isPlaying !== (last === "playing")) options.onPlayingChange?.(isPlaying);
}

/** Pauses every other player on the page. */
export function pauseOthers(playback: Playback): void {
  for (const other of [...sounding]) if (other !== playback) other.element?.pause();
}

/** Ends in an error, and tells the app. */
export function fail(playback: Playback, error: AudioPlayerError): void {
  const { buffering, failures, options } = playback;
  playback.retriedFile = undefined;
  buffering.stop();
  failures.set(untrack(failures) + 1);
  setStatus(playback, "error");
  options.onError?.(error);
}
