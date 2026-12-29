import { untrack } from "@rivetjs/reactivity";

import { setControlledValue } from "../interactions/controllable.ts";
import type { MediaControls } from "./media-controls.ts";
import { fail, pauseOthers, read, setStatus } from "./playback.ts";
import type { Playback } from "./playback.ts";
import type { AudioPlayerError } from "./types.ts";

/** What to do for each event of the `<audio>` element, by its name. */
export type AudioEvents = Record<string, (audio: HTMLAudioElement) => void>;

/** What `MediaError.code` means. Every other code is a file that cannot be played. */
const REASONS: Record<number, AudioPlayerError["reason"]> = { 2: "network", 3: "decode" };

/** The state follows the element, so native controls and media keys work too. */
export const createAudioEvents = (playback: Playback, media: MediaControls): AudioEvents => ({
  ...soundEvents(playback, media),
  ...fileEvents(playback, media),
});

/** Events of a sound that starts, waits and stops. */
function soundEvents(playback: Playback, media: MediaControls): AudioEvents {
  const { buffering, failures, options, status } = playback;
  /** The sound starts. A retry counts as playing once there is something to hear. */
  const onPlay = (): void => {
    if (playback.retriedFile !== undefined) return;
    if (untrack(() => read(options.isExclusive)) !== false) pauseOthers(playback);
    setStatus(playback, "playing");
    media.claim();
  };
  const events: AudioEvents = {
    play: onPlay,
    playing() {
      buffering.stop();
      failures.set(0);
      if (playback.retriedFile === undefined) return;
      playback.retriedFile = undefined;
      onPlay();
    },
    pause(audio) {
      // `ended` follows, or the file failed.
      if (audio.ended || playback.retriedFile !== undefined || untrack(status) === "error") return;
      buffering.stop();
      setStatus(playback, "paused");
    },
    ended() {
      buffering.stop();
      setStatus(playback, "ended");
      options.onEnded?.();
    },
    waiting: () => buffering.start(),
    canplay() {
      if (playback.retriedFile === undefined) buffering.stop();
    },
  };
  return events;
}

/** Events of the file and of its settings: length, time, speed, mute, errors. */
function fileEvents(playback: Playback, media: MediaControls): AudioEvents {
  const { buffering, failures, fileLength, muted, position, rate } = playback;
  const events: AudioEvents = {
    durationchange({ duration }) {
      // Recordings can report `Infinity`.
      fileLength.set(Number.isFinite(duration) && duration > 0 ? duration : 0);
      media.showPosition();
    },
    // Keeps the time going in a background tab, where no frame runs.
    timeupdate() {
      if (!position.isHeld()) position.show();
    },
    seeked: () => media.showPosition(),
    ratechange({ playbackRate }) {
      if (playbackRate !== untrack(rate.value)) setControlledValue(rate, playbackRate);
      media.showPosition();
    },
    volumechange(audio) {
      if (audio.muted !== untrack(muted.value)) setControlledValue(muted, audio.muted);
    },
    error({ error }) {
      if (error) fail(playback, { reason: REASONS[error.code] ?? "unsupported", message: error.message });
    },
    // The element got another file, or loads the same one again.
    emptied({ src }) {
      if (playback.retriedFile === src) return;
      playback.retriedFile = undefined;
      buffering.stop();
      fileLength.set(0);
      failures.set(0);
      position.letGo();
      setStatus(playback, "idle");
      position.show();
    },
  };
  return events;
}
