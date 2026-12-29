import { effect, onCleanup, untrack } from "@rivetjs/reactivity";

import { createAudioEvents } from "./audio-events.ts";
import type { MediaControls } from "./media-controls.ts";
import { setStatus } from "./playback.ts";
import type { Playback } from "./playback.ts";

/** Lets a player follow its element, until the component around it leaves. */
export function connectAudio(playback: Playback, audio: HTMLAudioElement, media: MediaControls): void {
  const events = createAudioEvents(playback, media);
  /** Passes an event to the function with its name. */
  const listener = (event: Event): void => events[event.type]!(audio);
  let isGone = false;
  let stopSettings: (() => void) | undefined;

  playback.element = audio;
  for (const type of Object.keys(events)) audio.addEventListener(type, listener);

  // After the markup is done: on a resumed page the element may be loaded, or have failed, long before.
  queueMicrotask(() => {
    if (isGone) return;
    if (audio.duration > 0) events.durationchange!(audio);
    if (audio.error) events.error!(audio);
    else if (!audio.paused) events.play!(audio);
    stopSettings = applySettings(playback, audio);
  });

  onCleanup(() => {
    isGone = true;
    stopSettings?.();
    // Nobody hears it any more, and the button outside says so.
    playback.buffering.stop();
    if (untrack(playback.status) === "playing") setStatus(playback, "paused");
    for (const type of Object.keys(events)) audio.removeEventListener(type, listener);
    media.release();
    // An element that left the page keeps playing otherwise.
    audio.pause();
    playback.element = undefined;
  });
}

/** Keeps mute and speed of the element as they are set. Returns a function that ends it. */
function applySettings({ muted, rate }: Playback, audio: HTMLAudioElement): () => void {
  const stopMute = effect(() => {
    const isMuted = muted.value();
    if (audio.muted !== isMuted) audio.muted = isMuted;
  });
  const stopRate = effect(() => {
    const value = rate.value();
    // Loading a file goes back to `defaultPlaybackRate`.
    audio.defaultPlaybackRate = value;
    audio.playbackRate = value;
  });
  return () => {
    stopMute();
    stopRate();
  };
}
