import { SpeechInputBar } from "./bar.tsx";
import type { SpeechInputBarProps } from "./bar.tsx";
import {
  SpeechInputCancelButton,
  SpeechInputConfirmButton,
  SpeechInputRetryButton,
  SpeechInputTrigger,
} from "./buttons.tsx";
import type { SpeechInputButtonProps, SpeechInputConfirmButtonProps } from "./buttons.tsx";
import { SpeechInputRoot } from "./root.tsx";
import type { SpeechInputRootProps } from "./root.tsx";
import { SpeechInputLabel, SpeechInputTimer } from "./texts.tsx";
import type { SpeechInputTextProps } from "./texts.tsx";
import { SpeechInputWaveform } from "./waveform.tsx";
import type { SpeechInputWaveformProps } from "./waveform.tsx";

/** Talk instead of typing: one button that becomes a recorder with a level, a clock, Cancel and Done. */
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

/** The props of the parts by name, such as `SpeechInput["BarProps"]`. */
export type SpeechInput = {
  Props: SpeechInputRootProps;
  RootProps: SpeechInputRootProps;
  BarProps: SpeechInputBarProps;
  TriggerProps: SpeechInputButtonProps;
  LabelProps: SpeechInputTextProps;
  TimerProps: SpeechInputTextProps;
  WaveformProps: SpeechInputWaveformProps;
  CancelButtonProps: SpeechInputButtonProps;
  ConfirmButtonProps: SpeechInputConfirmButtonProps;
  RetryButtonProps: SpeechInputButtonProps;
};

export { speechInputVariants } from "../../../styles/src/components/speech-input/index.ts";
export type { SpeechInputVariants } from "../../../styles/src/components/speech-input/index.ts";
export type {
  SpeechInputMode,
  SpeechInputStatus,
  SpeechStart as SpeechInputStart,
  SpeechTake as SpeechInputTake,
} from "@rivetjs/cdk/speech-input";
export * from "./bar.tsx";
export * from "./buttons.tsx";
export { useSpeechInput } from "./context.ts";
export type { SpeechInputLabels } from "./labels.ts";
export { SpeechInputRoot } from "./root.tsx";
export type { SpeechInputRootProps, SpeechInputRootProps as SpeechInputProps } from "./root.tsx";
export * from "./texts.tsx";
export type { SpeechInputControls, SpeechInputSlot, SpeechInputVariant } from "./types.ts";
export * from "./waveform.tsx";
