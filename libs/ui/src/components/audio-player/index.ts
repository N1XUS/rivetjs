import { AudioPlayerPlayButton, AudioPlayerSpeedButton, AudioPlayerVolumeButton } from "./buttons.tsx";
import type { AudioPlayerButtonProps, AudioPlayerSpeedButtonProps } from "./buttons.tsx";
import { AudioPlayerError, AudioPlayerRetryButton } from "./error.tsx";
import type { AudioPlayerErrorProps, AudioPlayerRetryButtonProps } from "./error.tsx";
import {
  AudioPlayerActions,
  AudioPlayerControls,
  AudioPlayerDescription,
  AudioPlayerExtra,
  AudioPlayerMeta,
  AudioPlayerTitle,
} from "./layout.tsx";
import type { AudioPlayerExtraProps } from "./layout.tsx";
import { AudioPlayerRoot } from "./root.tsx";
import type { AudioPlayerRootProps } from "./root.tsx";
import { AudioPlayerTime } from "./time.tsx";
import type { AudioPlayerTimeProps } from "./time.tsx";
import type { AudioPlayerPartProps, AudioPlayerTextProps } from "./types.ts";
import { AudioPlayerWaveform } from "./waveform.tsx";
import type { AudioPlayerWaveformProps } from "./waveform.tsx";

/** Plays one recording: bars to move along, time, speed and mute. */
export const AudioPlayer = Object.assign(AudioPlayerRoot, {
  Root: AudioPlayerRoot,
  Meta: AudioPlayerMeta,
  Title: AudioPlayerTitle,
  Description: AudioPlayerDescription,
  Actions: AudioPlayerActions,
  Controls: AudioPlayerControls,
  PlayButton: AudioPlayerPlayButton,
  Waveform: AudioPlayerWaveform,
  Time: AudioPlayerTime,
  Extra: AudioPlayerExtra,
  SpeedButton: AudioPlayerSpeedButton,
  VolumeButton: AudioPlayerVolumeButton,
  Error: AudioPlayerError,
  RetryButton: AudioPlayerRetryButton,
});

/** The props of the parts by name, such as `AudioPlayer["TimeProps"]`. */
export type AudioPlayer = {
  Props: AudioPlayerRootProps;
  RootProps: AudioPlayerRootProps;
  MetaProps: AudioPlayerPartProps;
  TitleProps: AudioPlayerTextProps;
  DescriptionProps: AudioPlayerTextProps;
  ActionsProps: AudioPlayerPartProps;
  ControlsProps: AudioPlayerPartProps;
  PlayButtonProps: AudioPlayerButtonProps;
  WaveformProps: AudioPlayerWaveformProps;
  TimeProps: AudioPlayerTimeProps;
  ExtraProps: AudioPlayerExtraProps;
  SpeedButtonProps: AudioPlayerSpeedButtonProps;
  VolumeButtonProps: AudioPlayerButtonProps;
  ErrorProps: AudioPlayerErrorProps;
  RetryButtonProps: AudioPlayerRetryButtonProps;
};

export { audioPlayerVariants } from "../../../styles/src/components/audio-player/index.ts";
export type { AudioPlayerVariants } from "../../../styles/src/components/audio-player/index.ts";
export * from "./buttons.tsx";
export { useAudioPlayer } from "./context.ts";
export * from "./error.tsx";
export type { AudioPlayerLabels } from "./labels.ts";
export * from "./layout.tsx";
export { AudioPlayerRoot } from "./root.tsx";
export type { AudioPlayerRootProps, AudioPlayerRootProps as AudioPlayerProps } from "./root.tsx";
export * from "./time.tsx";
export type { AudioPlayerPartProps, AudioPlayerSlot, AudioPlayerTextProps } from "./types.ts";
export * from "./waveform.tsx";
