import { LightPadBrightness, LightPadField, LightPadHeader, LightPadModes, LightPadPresets, LightPadRoot } from "./light-pad.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const LightPad = Object.assign(LightPadRoot, {
  Root: LightPadRoot,
  Header: LightPadHeader,
  Modes: LightPadModes,
  Field: LightPadField,
  Presets: LightPadPresets,
  Brightness: LightPadBrightness,
});

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { LightPadBrightness, LightPadField, LightPadHeader, LightPadModes, LightPadPresets, LightPadRoot } from "./light-pad.tsx";

export type {
  LightPadBrightnessProps,
  LightPadFieldProps,
  LightPadHeaderProps,
  LightPadLabels,
  LightPadModesProps,
  LightPadPresetsProps,
  LightPadRootProps,
} from "./light-pad.tsx";
export type { LightPadRootProps as LightPadProps } from "./light-pad.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { lightPadVariants } from "../../../styles/src/components/light-pad/index.ts";

export type { LightPadVariants } from "../../../styles/src/components/light-pad/index.ts";
