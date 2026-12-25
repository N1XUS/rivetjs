import {
  AudioPlayerActions,
  AudioPlayerControls,
  AudioPlayerDescription,
  AudioPlayerError,
  AudioPlayerMeta,
  AudioPlayerPlayButton,
  AudioPlayerRoot,
  AudioPlayerSpeedButton,
  AudioPlayerTime,
  AudioPlayerTitle,
  AudioPlayerVolumeButton,
  AudioPlayerWaveform,
} from "./audio-player.tsx";
import type {
  AudioPlayerButtonProps,
  AudioPlayerErrorProps,
  AudioPlayerPartProps,
  AudioPlayerRootProps,
  AudioPlayerSpeedButtonProps,
  AudioPlayerTextProps,
  AudioPlayerTimeProps,
  AudioPlayerWaveformProps,
} from "./audio-player.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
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
  SpeedButton: AudioPlayerSpeedButton,
  VolumeButton: AudioPlayerVolumeButton,
  Error: AudioPlayerError,
});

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
  SpeedButtonProps: AudioPlayerSpeedButtonProps;
  VolumeButtonProps: AudioPlayerButtonProps;
  ErrorProps: AudioPlayerErrorProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export {
  AudioPlayerActions,
  AudioPlayerControls,
  AudioPlayerDescription,
  AudioPlayerError,
  AudioPlayerMeta,
  AudioPlayerPlayButton,
  AudioPlayerRoot,
  AudioPlayerSpeedButton,
  AudioPlayerTime,
  AudioPlayerTitle,
  AudioPlayerVolumeButton,
  AudioPlayerWaveform,
} from "./audio-player.tsx";
export type {
  AudioPlayerButtonProps,
  AudioPlayerErrorProps,
  AudioPlayerLabels,
  AudioPlayerPartProps,
  AudioPlayerRootProps,
  AudioPlayerRootProps as AudioPlayerProps,
  AudioPlayerSpeedButtonProps,
  AudioPlayerTextProps,
  AudioPlayerTimeProps,
  AudioPlayerWaveformProps,
} from "./audio-player.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { audioPlayerVariants } from "../../../styles/src/components/audio-player/index.ts";

export type { AudioPlayerVariants } from "../../../styles/src/components/audio-player/index.ts";
