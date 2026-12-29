import type { AudioPlayerOptions } from "@rivetjs/cdk/audio-player";

import { accessorIfLive } from "../../utils/live.tsx";
import type { AudioPlayerRootProps } from "./root.tsx";

/** Turns the props of the root into what the cdk wants. Handlers are read when they are called. */
export const playerOptions = (props: AudioPlayerRootProps): AudioPlayerOptions => {
  const options: AudioPlayerOptions = {
    duration: () => props.duration,
    isExclusive: () => props.isExclusive,
    isDisabled: () => props.isDisabled,
    isMuted: accessorIfLive(props, "isMuted") as boolean | (() => boolean) | undefined,
    defaultMuted: props.defaultMuted,
    onMuteChange: (isMuted) => props.onMuteChange?.(isMuted),
    playbackRate: accessorIfLive(props, "playbackRate") as number | (() => number) | undefined,
    defaultPlaybackRate: props.defaultPlaybackRate,
    onPlaybackRateChange: (rate) => props.onPlaybackRateChange?.(rate),
    onPlayingChange: (isPlaying) => props.onPlayingChange?.(isPlaying),
    onEnded: () => props.onEnded?.(),
    onError: (error) => props.onError?.(error),
    mediaMetadata: () => props.mediaMetadata,
  };
  return options;
};
