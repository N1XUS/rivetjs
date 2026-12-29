import { untrack } from "@rivetjs/reactivity";

import type { AudioPlayer } from "./types.ts";

/** Seconds that a jump of the system moves, when it does not say. */
const JUMP_SECONDS = 10;

/** The media controls of the system: lock screen, media keys, headset. */
export interface MediaControls {
  /** Makes them control this player, and shows what it plays. */
  claim: () => void;
  /** Gives them back, if they still control this player. */
  release: () => void;
  /** Tells them the time and the length, if they control this player. */
  showPosition: () => void;
}

/** The player that the controls of the system belong to: the last one that started. */
let owner: AudioPlayer | undefined;

/** Connects a player to the media controls of the system. `metadata` is read when it starts. */
export function createMediaControls(
  player: AudioPlayer,
  metadata: () => MediaMetadataInit | undefined,
): MediaControls {
  const handlers: Partial<Record<MediaSessionAction, MediaSessionActionHandler>> = {
    play: () => player.play(),
    pause: () => player.pause(),
    seekbackward: ({ seekOffset }) => player.seek(player.position() - (seekOffset ?? JUMP_SECONDS)),
    seekforward: ({ seekOffset }) => player.seek(player.position() + (seekOffset ?? JUMP_SECONDS)),
    seekto: ({ seekTime }) => player.seek(seekTime ?? 0),
  };
  const actions = Object.keys(handlers) as MediaSessionAction[];

  const controls: MediaControls = {
    claim() {
      if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
      owner = player;
      const init = untrack(metadata);
      const canDescribe = init && typeof MediaMetadata === "function";
      navigator.mediaSession.metadata = canDescribe ? new MediaMetadata(init) : null;
      for (const action of actions) setHandler(action, handlers[action]!);
      controls.showPosition();
    },
    release() {
      if (owner !== player) return;
      owner = undefined;
      navigator.mediaSession.metadata = null;
      for (const action of actions) setHandler(action, null);
    },
    showPosition() {
      const audio = player.audio();
      if (owner !== player || !audio) return;
      const duration = untrack(player.duration);
      if (!Number.isFinite(duration) || duration <= 0) return;
      const position = Math.min(duration, audio.currentTime);
      try {
        navigator.mediaSession.setPositionState({ duration, playbackRate: audio.playbackRate, position });
      } catch {
        // Older browsers have no position state.
      }
    },
  };
  return controls;
}

/** Sets what one button of the system does, `null` for nothing. */
function setHandler(action: MediaSessionAction, handler: MediaSessionActionHandler | null): void {
  try {
    navigator.mediaSession.setActionHandler(action, handler);
  } catch {
    // This browser does not know the action.
  }
}
