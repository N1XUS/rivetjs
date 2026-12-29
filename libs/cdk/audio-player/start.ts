import { untrack } from "@rivetjs/reactivity";

import { setStatus } from "./playback.ts";
import type { Playback } from "./playback.ts";

/** Asks the browser for sound. The events of the element tell what came of it. */
export function startSound(playback: Playback): void {
  const audio = playback.element;
  if (!audio) return;
  const isRetry = playback.retriedFile !== undefined;
  audio.play().catch((error: unknown) => {
    const name = (error as DOMException | undefined)?.name;
    // Autoplay was refused: nothing is broken, and the next press plays.
    const isRefused = name === "NotAllowedError";
    // A pause or another file came first. Only a retry has to be told, or it waits for a sound that never starts.
    const isRetryCut = name === "AbortError" && isRetry && playback.retriedFile !== undefined;
    // Everything else also arrives as an `error` event.
    if (!isRefused && !isRetryCut) return;
    playback.retriedFile = undefined;
    playback.buffering.stop();
    if (audio.paused) setStatus(playback, audio.currentTime > 0 ? "paused" : "idle");
  });
}

/** Loads the file again, and plays from where it stopped. Runs in the press, or the browser refuses the sound. */
export function retrySound(playback: Playback): void {
  const audio = playback.element;
  if (!audio || playback.retriedFile !== undefined) return;
  const time = audio.currentTime || untrack(playback.position.seconds);
  playback.retriedFile = audio.src;
  playback.buffering.showNow();
  audio.load();
  if (time) audio.currentTime = time;
  startSound(playback);
}
