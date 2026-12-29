import { LightPadBrightness } from "./brightness.tsx";
import type { LightPadBrightnessProps } from "./brightness.tsx";
import { LightPadField } from "./field.tsx";
import type { LightPadFieldProps } from "./field.tsx";
import { LightPadHeader, LightPadLabel, LightPadTitle } from "./header.tsx";
import type { LightPadHeaderProps, LightPadLabelProps, LightPadTitleProps } from "./header.tsx";
import { LightPadMode, LightPadModes } from "./modes.tsx";
import type { LightPadModeProps, LightPadModesProps } from "./modes.tsx";
import { LightPadPreset, LightPadPresets } from "./presets.tsx";
import type { LightPadPresetProps, LightPadPresetsProps } from "./presets.tsx";
import { LightPadRoot } from "./root.tsx";
import type { LightPadRootProps } from "./root.tsx";
import { LightPadRetryButton, LightPadStatus } from "./status.tsx";
import type { LightPadRetryButtonProps, LightPadStatusProps } from "./status.tsx";

/** The light of a lamp under one finger: a white tone, a color, or a gradient of three. */
export const LightPad = Object.assign(LightPadRoot, {
  Root: LightPadRoot,
  Header: LightPadHeader,
  Title: LightPadTitle,
  Label: LightPadLabel,
  Status: LightPadStatus,
  RetryButton: LightPadRetryButton,
  Modes: LightPadModes,
  Mode: LightPadMode,
  Field: LightPadField,
  Presets: LightPadPresets,
  Preset: LightPadPreset,
  Brightness: LightPadBrightness,
});

export { lightPadVariants } from "../../../styles/src/components/light-pad/index.ts";
export type { LightPadVariants } from "../../../styles/src/components/light-pad/index.ts";
export { useLightPad } from "./context.ts";
export type { LightPadPartState, LightPadState } from "./context.ts";
export type { LightPadLabels } from "./labels.ts";
export type { LightPadModeState } from "./modes.tsx";
export type { LightPadPresetState } from "./presets.tsx";
export type { LightPadRootProps as LightPadProps } from "./root.tsx";
export {
  LightPadBrightness,
  LightPadField,
  LightPadHeader,
  LightPadLabel,
  LightPadMode,
  LightPadModes,
  LightPadPreset,
  LightPadPresets,
  LightPadRetryButton,
  LightPadRoot,
  LightPadStatus,
  LightPadTitle,
};
export type {
  LightPadBrightnessProps,
  LightPadFieldProps,
  LightPadHeaderProps,
  LightPadLabelProps,
  LightPadModeProps,
  LightPadModesProps,
  LightPadPresetProps,
  LightPadPresetsProps,
  LightPadRetryButtonProps,
  LightPadRootProps,
  LightPadStatusProps,
  LightPadTitleProps,
};
