import { untrack } from "@rivetjs/reactivity";

import { setControlledValue } from "../interactions/controllable.ts";
import { connectAudio } from "./connect.ts";
import { createMediaControls } from "./media-controls.ts";
import { createPlayback, read, setStatus } from "./playback.ts";
import { retrySound, startSound } from "./start.ts";
import type { AudioPlayer, AudioPlayerOptions } from "./types.ts";

/** Creates a player around one `<audio>` element: give `ref` to it, and draw the rest from the state. */
export function createAudioPlayer(options: AudioPlayerOptions = {}): AudioPlayer {
  const playback = createPlayback(options);
  const { buffering, duration, failures, isDisabled, muted, position, rate, status } = playback;
  /** Tells whether the sound can be started and moved. */
  const canPlay = (): boolean => !untrack(isDisabled) && untrack(status) !== "error";

  const player: AudioPlayer = {
    ref: (audio) => connectAudio(playback, audio, media),
    audio: () => playback.element,
    status,
    isBuffering: buffering.isShown,
    seconds: position.seconds,
    duration,
    isMuted: () => muted.value(),
    playbackRate: () => rate.value(),
    isDisabled,
    failures,
    position: position.now,
    play() {
      if (!canPlay()) return;
      position.letGo();
      startSound(playback);
    },
    pause: () => playback.element?.pause(),
    toggle() {
      if (untrack(status) === "playing") player.pause();
      else player.play();
    },
    seek(time) {
      position.letGo();
      const audio = playback.element;
      if (!audio || !canPlay()) return;
      const total = untrack(duration);
      audio.currentTime = Math.max(0, total ? Math.min(total, time) : time);
      if (untrack(status) === "ended" && audio.currentTime < total) setStatus(playback, "paused");
      position.show();
    },
    scrub: position.hold,
    setMuted: (isMuted) => setControlledValue(muted, isMuted),
    setPlaybackRate: (value) => setControlledValue(rate, value),
    retry: () => retrySound(playback),
    watch: position.watch,
  };
  const media = createMediaControls(player, () => read(options.mediaMetadata));
  return player;
}
