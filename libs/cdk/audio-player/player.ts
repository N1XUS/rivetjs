// Playback behaviour around one `<audio>` element: status, seek and scrub, speed, mute, errors and retry, one player at a
// time, the system media controls. Bring your own markup, or use `@rivetjs/ui/audio-player`.
//
// DOM contract:
// - root `[data-audio-player]` around the `<audio ref={player.ref}>`; the styled layer mirrors the state on it as
//   `data-status` (idle | playing | paused | ended | error), `data-playing`, `data-buffering`, `data-muted`, `data-disabled`.
// - every `[data-audio-progress]` inside the root gets `--audio-progress` (0–1) while the sound plays. The position moves
//   every frame, so it lives in CSS and never in a signal; `seconds()` changes once a second.
// - scrubbing: `./scrub.ts`; words that follow the sound: `./transcript.ts`.
import { createContext, effect, onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import { controllable, setControlledValue } from "../interactions/controllable.ts";

export * from "./scrub.ts";
export * from "./transcript.ts";

export type AudioStatus = "idle" | "playing" | "paused" | "ended" | "error";

export interface AudioPlayerError {
  /** `"network"`: the download broke off. `"decode"`: the file is damaged. `"unsupported"`: missing file or unknown format. */
  readonly reason: "network" | "decode" | "unsupported";
  /** What the browser said. For logs, not for people. */
  readonly message: string;
}

type MaybeAccessor<T> = T | (() => T);
const read = <T>(value: MaybeAccessor<T>): T => (typeof value === "function" ? (value as () => T)() : value);

export interface AudioPlayerOptions {
  /** Length in seconds, when you know it. Shown before the file loads, and used for recordings that do not carry their length. */
  duration?: MaybeAccessor<number | undefined>;
  /** Pauses every other player on the page when this one starts. @default true */
  isExclusive?: MaybeAccessor<boolean | undefined>;
  /** @default false */
  isDisabled?: MaybeAccessor<boolean | undefined>;
  /** Muted (controlled): a value, a Signal or an accessor. */
  isMuted?: boolean | Signal<boolean> | (() => boolean);
  /** @default false */
  defaultMuted?: boolean;
  onMuteChange?: (isMuted: boolean) => void;
  /** Speed (controlled): a value, a Signal or an accessor. The pitch stays the same. */
  playbackRate?: number | Signal<number> | (() => number);
  /** @default 1 */
  defaultPlaybackRate?: number;
  onPlaybackRateChange?: (rate: number) => void;
  onPlayingChange?: (isPlaying: boolean) => void;
  onEnded?: () => void;
  onError?: (error: AudioPlayerError) => void;
  /** Title, artist and artwork for the lock screen and media keys. */
  mediaMetadata?: MaybeAccessor<MediaMetadataInit | undefined>;
}

export interface AudioPlayer {
  /** For the `<audio>` element. */
  ref(audio: HTMLAudioElement): void;
  audio(): HTMLAudioElement | undefined;
  /** Tracked. */
  status(): AudioStatus;
  /** Tracked: the sound waits for data for longer than a moment. */
  isBuffering(): boolean;
  /** Tracked: the current time in whole seconds. */
  seconds(): number;
  /** Tracked: the length in seconds, 0 while unknown. */
  duration(): number;
  /** Tracked. */
  isMuted(): boolean;
  /** Tracked. */
  playbackRate(): number;
  /** Tracked. */
  isDisabled(): boolean;
  /** Tracked: how many times loading failed. */
  failures(): number;
  /** The exact time now, or the time under the pointer while scrubbing. Not tracked. */
  position(): number;
  play(): void;
  pause(): void;
  toggle(): void;
  seek(time: number): void;
  /** Shows a time without moving the sound; `undefined` goes back. `seek` ends it. */
  scrub(time: number | undefined): void;
  setMuted(isMuted: boolean): void;
  setPlaybackRate(rate: number): void;
  /** Loads the file again after an error and goes on where it stopped. */
  retry(): void;
  /** Runs `fn` with the time on every frame while it plays, and after a seek. Returns a function that ends it. */
  watch(fn: (time: number) => void): () => void;
}

/** The player around a part, e.g. for a transcript. */
export const AudioPlayerContext = createContext<AudioPlayer | undefined>(undefined);

/** Players that make a sound now. */
const sounding = new Set<AudioPlayer>();
/** The player the system media controls belong to. */
let mediaOwner: AudioPlayer | undefined;
/** Waiting shorter than this is not shown. */
const BUFFER_DELAY = 250;

const REASONS: Record<number, AudioPlayerError["reason"]> = { 2: "network", 3: "decode" };

export function createAudioPlayer(options: AudioPlayerOptions = {}): AudioPlayer {
  const status = signal<AudioStatus>("idle");
  const buffering = signal(false);
  const seconds = signal(0);
  const length = signal(0);
  const failures = signal(0);
  const muted = controllable<boolean>(options.isMuted, options.defaultMuted ?? false, options.onMuteChange);
  const rate = controllable<number>(options.playbackRate, options.defaultPlaybackRate ?? 1, options.onPlaybackRateChange);
  const watchers = new Set<(time: number) => void>();

  let element: HTMLAudioElement | undefined;
  let scrubbed: number | undefined;
  let isRetrying = false;
  /** The file a retry loads: `emptied` for another one ends the retry. */
  let retried = "";
  let frame = 0;
  let bufferTimer: ReturnType<typeof setTimeout> | undefined;
  let written = "";
  let marked: HTMLElement[] = [];

  const duration = (): number => length() || read(options.duration) || 0;
  const isDisabled = (): boolean => read(options.isDisabled) === true;
  const position = (): number => scrubbed ?? element?.currentTime ?? 0;

  /** Shows the current position everywhere: CSS variable, whole seconds, watchers. */
  const publish = (): void => {
    const time = position();
    const total = untrack(duration);
    const whole = Math.floor(time + 0.001);
    if (whole !== untrack(seconds) || !frame) {
      seconds.set(whole);
      marked = [...(element?.closest("[data-audio-player]")?.querySelectorAll<HTMLElement>("[data-audio-progress]") ?? [])];
      written = "";
    }
    const share = total ? Math.min(1, time / total).toFixed(3) : "0";
    if (share !== written) {
      written = share;
      for (const target of marked) target.style.setProperty("--audio-progress", share);
    }
    for (const watcher of watchers) watcher(time);
  };
  const run = (): void => {
    publish();
    frame = requestAnimationFrame(run);
  };
  const setRunning = (isRunning: boolean): void => {
    cancelAnimationFrame(frame);
    frame = 0;
    if (isRunning) run();
    else publish();
  };

  const setStatus = (next: AudioStatus): void => {
    const was = untrack(status);
    if (was === next) return;
    status.set(next);
    const isPlaying = next === "playing";
    if (isPlaying) sounding.add(player);
    else sounding.delete(player);
    setRunning(isPlaying);
    if (isPlaying !== (was === "playing")) options.onPlayingChange?.(isPlaying);
  };
  const setBuffering = (isWaiting: boolean): void => {
    clearTimeout(bufferTimer);
    bufferTimer = undefined;
    if (isWaiting) bufferTimer = setTimeout(() => buffering.set(true), BUFFER_DELAY);
    else buffering.set(false);
  };
  const fail = (error: AudioPlayerError): void => {
    isRetrying = false;
    setBuffering(false);
    failures.set(untrack(failures) + 1);
    setStatus("error");
    options.onError?.(error);
  };
  const applyRate = (value: number): void => {
    if (!element) return;
    // Loading a file goes back to `defaultPlaybackRate`.
    element.defaultPlaybackRate = value;
    element.playbackRate = value;
  };

  const start = (): void => {
    const audio = element;
    if (!audio) return;
    const isRetry = isRetrying;
    audio.play().catch((error: unknown) => {
      const name = (error as { name?: string } | undefined)?.name;
      // Autoplay refused: nothing is broken, the next press plays. AbortError: a pause or another file came first, which only
      // a retry has to be told, or it would wait for a sound that never starts.
      if (name === "NotAllowedError" || (name === "AbortError" && isRetry && isRetrying)) {
        isRetrying = false;
        setBuffering(false);
        if (audio.paused) setStatus(audio.currentTime > 0 ? "paused" : "idle");
      }
      // Everything else also arrives as an `error` event.
    });
  };

  const showPosition = (): void => {
    if (mediaOwner !== player || !element) return;
    const total = untrack(duration);
    if (!Number.isFinite(total) || total <= 0) return;
    try {
      navigator.mediaSession.setPositionState({ duration: total, playbackRate: element.playbackRate, position: Math.min(total, element.currentTime) });
    } catch {
      // Older browsers have no position state.
    }
  };
  const claimMedia = (): void => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    mediaOwner = player;
    const metadata = untrack(() => read(options.mediaMetadata));
    session.metadata = metadata && typeof MediaMetadata === "function" ? new MediaMetadata(metadata) : null;
    const actions: [MediaSessionAction, MediaSessionActionHandler][] = [
      ["play", () => player.play()],
      ["pause", () => player.pause()],
      ["seekbackward", (details) => player.seek(position() - (details.seekOffset ?? 10))],
      ["seekforward", (details) => player.seek(position() + (details.seekOffset ?? 10))],
      ["seekto", (details) => player.seek(details.seekTime ?? 0)],
    ];
    for (const [action, handler] of actions) {
      try {
        session.setActionHandler(action, handler);
      } catch {
        // This browser does not know the action.
      }
    }
    showPosition();
  };
  const releaseMedia = (): void => {
    if (mediaOwner !== player) return;
    mediaOwner = undefined;
    navigator.mediaSession.metadata = null;
    for (const action of ["play", "pause", "seekbackward", "seekforward", "seekto"] as const) {
      try {
        navigator.mediaSession.setActionHandler(action, null);
      } catch {
        // As above.
      }
    }
  };

  const events: Record<string, (audio: HTMLAudioElement) => void> = {
    play() {
      if (isRetrying) return;
      if (untrack(() => read(options.isExclusive)) !== false) for (const other of [...sounding]) if (other !== player) other.pause();
      setStatus("playing");
      claimMedia();
    },
    playing(audio) {
      setBuffering(false);
      failures.set(0);
      if (!isRetrying) return;
      isRetrying = false;
      events.play!(audio);
    },
    pause(audio) {
      // `ended` follows, or the file failed.
      if (audio.ended || isRetrying || untrack(status) === "error") return;
      setBuffering(false);
      setStatus("paused");
    },
    ended() {
      setBuffering(false);
      setStatus("ended");
      options.onEnded?.();
    },
    waiting() {
      setBuffering(true);
    },
    canplay() {
      if (!isRetrying) setBuffering(false);
    },
    durationchange(audio) {
      length.set(Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0);
      showPosition();
    },
    // Keeps the time going in a background tab, where no frame runs.
    timeupdate() {
      if (scrubbed === undefined) publish();
    },
    seeked() {
      showPosition();
    },
    ratechange(audio) {
      if (audio.playbackRate !== untrack(rate.value)) setControlledValue(rate, audio.playbackRate);
      showPosition();
    },
    volumechange(audio) {
      if (audio.muted !== untrack(muted.value)) setControlledValue(muted, audio.muted);
    },
    error(audio) {
      if (!audio.error) return;
      fail({ reason: REASONS[audio.error.code] ?? "unsupported", message: audio.error.message });
    },
    // Another file.
    emptied(audio) {
      if (isRetrying && audio.src === retried) return;
      isRetrying = false;
      setBuffering(false);
      length.set(0);
      failures.set(0);
      scrubbed = undefined;
      setStatus("idle");
      publish();
    },
  };

  const player: AudioPlayer = {
    ref(audio) {
      element = audio;
      const listener = (event: Event) => events[event.type]!(audio);
      for (const type of Object.keys(events)) audio.addEventListener(type, listener);
      let isGone = false;
      let stop: (() => void) | undefined;
      // After the markup is done: on a resumed page the element may be loaded, or have failed, long before.
      queueMicrotask(() => {
        if (isGone) return;
        if (audio.duration > 0) events.durationchange!(audio);
        if (audio.error) events.error!(audio);
        else if (!audio.paused) events.play!(audio);
        const mute = effect(() => {
          const value = muted.value();
          if (audio.muted !== value) audio.muted = value;
        });
        const speed = effect(() => applyRate(rate.value()));
        stop = () => (mute(), speed());
      });
      onCleanup(() => {
        isGone = true;
        stop?.();
        // Nobody hears it any more, and the button outside says so.
        setBuffering(false);
        if (untrack(status) === "playing") setStatus("paused");
        for (const type of Object.keys(events)) audio.removeEventListener(type, listener);
        cancelAnimationFrame(frame);
        clearTimeout(bufferTimer);
        sounding.delete(player);
        releaseMedia();
        // An element that left the page keeps playing otherwise.
        audio.pause();
        element = undefined;
      });
    },
    audio: () => element,
    status,
    isBuffering: buffering,
    seconds,
    duration,
    isMuted: () => muted.value(),
    playbackRate: () => rate.value(),
    isDisabled,
    failures,
    position,
    play() {
      if (untrack(isDisabled) || untrack(status) === "error") return;
      scrubbed = undefined;
      start();
    },
    pause() {
      element?.pause();
    },
    toggle() {
      if (untrack(status) === "playing") player.pause();
      else player.play();
    },
    seek(time) {
      scrubbed = undefined;
      if (!element || untrack(isDisabled) || untrack(status) === "error") return;
      const total = untrack(duration);
      element.currentTime = Math.max(0, total ? Math.min(total, time) : time);
      if (untrack(status) === "ended" && element.currentTime < total) setStatus("paused");
      publish();
    },
    scrub(time) {
      scrubbed = time;
      publish();
    },
    setMuted(value) {
      setControlledValue(muted, value);
    },
    setPlaybackRate(value) {
      setControlledValue(rate, value);
    },
    retry() {
      const audio = element;
      if (!audio || isRetrying) return;
      const time = audio.currentTime || untrack(seconds);
      isRetrying = true;
      retried = audio.src;
      buffering.set(true);
      audio.load();
      if (time) audio.currentTime = time;
      start();
    },
    watch(fn) {
      watchers.add(fn);
      fn(position());
      return () => void watchers.delete(fn);
    },
  };
  return player;
}
