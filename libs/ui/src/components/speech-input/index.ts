import {
  SpeechInputBar,
  SpeechInputCancelButton,
  SpeechInputConfirmButton,
  SpeechInputLabel,
  SpeechInputRetryButton,
  SpeechInputRoot,
  SpeechInputTimer,
  SpeechInputTrigger,
  SpeechInputWaveform,
} from "./speech-input.tsx";
import type { SpeechInputBarProps, SpeechInputButtonProps, SpeechInputRootProps, SpeechInputTextProps, SpeechInputWaveformProps } from "./speech-input.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const SpeechInput = Object.assign(SpeechInputRoot, {
  Root: SpeechInputRoot,
  Bar: SpeechInputBar,
  Trigger: SpeechInputTrigger,
  Label: SpeechInputLabel,
  Timer: SpeechInputTimer,
  Waveform: SpeechInputWaveform,
  CancelButton: SpeechInputCancelButton,
  ConfirmButton: SpeechInputConfirmButton,
  RetryButton: SpeechInputRetryButton,
});

export type SpeechInput = {
  Props: SpeechInputRootProps;
  RootProps: SpeechInputRootProps;
  BarProps: SpeechInputBarProps;
  TriggerProps: SpeechInputButtonProps;
  LabelProps: SpeechInputTextProps;
  TimerProps: SpeechInputTextProps;
  WaveformProps: SpeechInputWaveformProps;
  CancelButtonProps: SpeechInputButtonProps;
  ConfirmButtonProps: SpeechInputButtonProps;
  RetryButtonProps: SpeechInputButtonProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export {
  SpeechInputRoot,
  SpeechInputBar,
  SpeechInputTrigger,
  SpeechInputLabel,
  SpeechInputTimer,
  SpeechInputWaveform,
  SpeechInputCancelButton,
  SpeechInputConfirmButton,
  SpeechInputRetryButton,
} from "./speech-input.tsx";
export type {
  SpeechInputRootProps,
  SpeechInputRootProps as SpeechInputProps,
  SpeechInputBarProps,
  SpeechInputButtonProps,
  SpeechInputTextProps,
  SpeechInputWaveformProps,
  SpeechInputVariant,
  SpeechInputLabels,
  SpeechInputMode,
  SpeechInputStatus,
  SpeechInputStart,
  SpeechInputTake,
} from "./speech-input.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { speechInputVariants } from "../../../styles/src/components/speech-input/index.ts";

export type { SpeechInputVariants } from "../../../styles/src/components/speech-input/index.ts";
